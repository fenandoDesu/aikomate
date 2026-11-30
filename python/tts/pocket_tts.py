from __future__ import annotations

import asyncio
from typing import AsyncIterator

import numpy as np

from .base import SpeakChunk, TTSEngine
from .kokoro_tts import (
    pocket_language_id,
    pocket_language_unsupported_reason,
    resample_audio,
)
from .pocket_clone_utils import is_safetensors_path, normalize_clone_paths, resolve_clone_source

# Built-in Pocket TTS voice prompts (Kyutai).
POCKET_VOICES = (
    "cosette",
    "marius",
    "javert",
    "alba",
    "jean",
    "anna",
    "vera",
    "fantine",
    "charles",
    "paul",
    "eponine",
    "azelma",
    "george",
    "mary",
    "jane",
    "michael",
    "eve",
    "bill_boerst",
    "peter_yearsley",
    "stuart_bell",
    "caro_davy",
    "giovanni",
    "lola",
    "juergen",
    "rafael",
    "estelle",
)
POCKET_VOICE_SET = frozenset(POCKET_VOICES)
DEFAULT_POCKET_VOICE = "alba"

# Lower temperature keeps cloned speaker identity more stable than the default 0.7.
CLONE_TEMPERATURE = 0.35


class PocketTTS(TTSEngine):
    name = "pocket"

    def __init__(
        self,
        *,
        voice: str = "alba",
        language: str = "en",
        target_sample_rate: int = 44100,
        voice_mode: str = "builtin",
        clone_path: str = "",
        clone_paths: list[str] | None = None,
        prefer_samples: bool = False,
    ):
        raw_voice = str(voice or DEFAULT_POCKET_VOICE).strip() or DEFAULT_POCKET_VOICE
        self.voice = raw_voice if raw_voice in POCKET_VOICE_SET else DEFAULT_POCKET_VOICE
        if self.voice != raw_voice:
            print(
                f"[pocket-tts] unknown builtin voice {raw_voice!r}; "
                f"falling back to {DEFAULT_POCKET_VOICE!r}",
                flush=True,
            )
        self.language = str(language or "en").strip().lower() or "en"
        self.target_sample_rate = int(target_sample_rate) or 44100
        self.voice_mode = str(voice_mode or "builtin").strip().lower() or "builtin"
        self.clone_path = str(clone_path or "").strip()
        self.clone_paths = normalize_clone_paths(
            clone_path=self.clone_path,
            clone_paths=clone_paths,
        )
        self.prefer_samples = bool(prefer_samples)
        self._model = None
        self._model_lang = None
        self._voice_state = None
        self._voice_key = None
        self._resolved_clone_source: str | None = None
        self.language_warning: str | None = pocket_language_unsupported_reason(self.language)

    def _voice_prompt(self) -> str:
        if self.voice_mode == "clone" and (self.clone_paths or self.clone_path):
            if not self._resolved_clone_source:
                self._resolved_clone_source = resolve_clone_source(
                    clone_path=self.clone_path,
                    clone_paths=self.clone_paths,
                    prefer_safetensors=not self.prefer_samples,
                )
            return self._resolved_clone_source or self.clone_path
        # Built-in prompts must stay in the known set — stale configs / typos
        # previously made get_state_for_audio_prompt fail for some users.
        if self.voice not in POCKET_VOICE_SET:
            return DEFAULT_POCKET_VOICE
        return self.voice

    def _uses_exported_clone(self) -> bool:
        prompt = self._voice_prompt()
        return self.voice_mode == "clone" and is_safetensors_path(prompt)

    def _ensure_model(self):
        from local.tts_setup import ensure_tts_packages_path
        ensure_tts_packages_path()
        language_id = pocket_language_id(self.language)
        if self.language_warning:
            print(f"[pocket-tts] {self.language_warning}", flush=True)
            print(
                f"[pocket-tts] loading Pocket model language={language_id!r} instead",
                flush=True,
            )
        if self._model is not None and self._model_lang == language_id:
            return self._model
        try:
            from pocket_tts import TTSModel
        except ImportError as exc:
            from local.runtime_packages import missing_package_message
            raise RuntimeError(
                missing_package_message("Pocket TTS", exc)
            ) from exc
        try:
            temp = CLONE_TEMPERATURE if self.voice_mode == "clone" else None
            if temp is None:
                self._model = TTSModel.load_model(language=language_id)
            else:
                self._model = TTSModel.load_model(language=language_id, temp=temp)
        except Exception as exc:
            # Last-resort: always try English so one bad language id does not
            # mark Local AI unavailable for every Pocket user.
            if language_id != "english":
                print(
                    f"[pocket-tts] load_model({language_id!r}) failed ({exc}); "
                    "retrying english",
                    flush=True,
                )
                temp = CLONE_TEMPERATURE if self.voice_mode == "clone" else None
                if temp is None:
                    self._model = TTSModel.load_model(language="english")
                else:
                    self._model = TTSModel.load_model(language="english", temp=temp)
                language_id = "english"
            else:
                raise
        self._model_lang = language_id
        self._voice_state = None
        self._voice_key = None
        self._resolved_clone_source = None
        return self._model

    def _ensure_voice_state(self):
        model = self._ensure_model()
        key = self._voice_prompt()
        if self._voice_state is not None and self._voice_key == key:
            return self._voice_state
        print(
            f"[pocket-tts] voice_mode={self.voice_mode} prompt={key!r} "
            f"lang={self.language} model_lang={self._model_lang} "
            f"prefer_samples={self.prefer_samples}"
        )
        try:
            # Official Pocket CLI always truncates long prompts to 30s; without this,
            # long YouTube/TikTok clips dilute speaker identity and clones collapse.
            self._voice_state = model.get_state_for_audio_prompt(key, truncate=True)
        except Exception as exc:
            if self.voice_mode == "builtin" and key != DEFAULT_POCKET_VOICE:
                print(
                    f"[pocket-tts] voice prompt {key!r} failed ({exc}); "
                    f"falling back to {DEFAULT_POCKET_VOICE!r}",
                    flush=True,
                )
                self.voice = DEFAULT_POCKET_VOICE
                key = DEFAULT_POCKET_VOICE
                self._voice_state = model.get_state_for_audio_prompt(key, truncate=True)
            else:
                raise
        self._voice_key = key
        return self._voice_state

    def _generate_sync(self, text: str) -> list[SpeakChunk]:
        return list(self._iter_chunks_sync(text))

    def _iter_chunks_sync(self, text: str):
        model = self._ensure_model()
        state = self._ensure_voice_state()
        native_sr = int(getattr(model, "sample_rate", 24000) or 24000)

        stream_fn = getattr(model, "generate_audio_stream", None)
        if callable(stream_fn):
            for audio in stream_fn(state, text, copy_state=True):
                arr = self._to_float32(audio)
                if not arr.size:
                    continue
                yield SpeakChunk(
                    text=text,
                    audio=resample_audio(arr, native_sr, self.target_sample_rate),
                    sample_rate=self.target_sample_rate,
                    phonemes="",
                    graphemes=text,
                )
            return

        arr = self._to_float32(model.generate_audio(state, text, copy_state=True))
        if not arr.size:
            return
        yield SpeakChunk(
            text=text,
            audio=resample_audio(arr, native_sr, self.target_sample_rate),
            sample_rate=self.target_sample_rate,
            phonemes="",
            graphemes=text,
        )

    @staticmethod
    def _to_float32(audio) -> np.ndarray:
        if hasattr(audio, "numpy"):
            try:
                audio = audio.numpy()
            except Exception:
                pass
        arr = np.asarray(audio, dtype=np.float32).reshape(-1)
        return np.clip(np.nan_to_num(arr), -1.0, 1.0)

    async def speak_stream(self, text: str) -> AsyncIterator[SpeakChunk]:
        cleaned = str(text or "").strip()
        if not cleaned:
            return

        loop = asyncio.get_running_loop()
        queue: asyncio.Queue = asyncio.Queue()

        def worker() -> None:
            try:
                for chunk in self._iter_chunks_sync(cleaned):
                    loop.call_soon_threadsafe(queue.put_nowait, chunk)
            except Exception as exc:
                loop.call_soon_threadsafe(queue.put_nowait, exc)
            finally:
                loop.call_soon_threadsafe(queue.put_nowait, None)

        task = asyncio.create_task(asyncio.to_thread(worker))
        try:
            while True:
                item = await queue.get()
                if item is None:
                    break
                if isinstance(item, Exception):
                    raise item
                yield item
        finally:
            await task

    async def validate(self) -> None:
        if self.voice_mode == "clone" and not (self.clone_paths or self.clone_path):
            raise RuntimeError("Pocket TTS clone path is not configured.")
        try:
            await asyncio.to_thread(self._ensure_model)
            # Exported .safetensors voices can play without live HF cloning access.
            # Only probe gated weights when we still need to encode raw audio.
            needs_live_encode = self.voice_mode == "clone" and not self._uses_exported_clone()
            if needs_live_encode:
                from local.pocket_clone_setup import (
                    format_pocket_clone_error,
                    probe_pocket_clone_access_sync,
                )

                access = await asyncio.to_thread(probe_pocket_clone_access_sync)
                if not access.get("ready"):
                    raise RuntimeError(
                        format_pocket_clone_error(
                            str(access.get("error") or ""),
                            hint=str(access.get("hint") or ""),
                        )
                    )
            await asyncio.to_thread(self._ensure_voice_state)
        except RuntimeError:
            raise
        except Exception as exc:
            from local.pocket_clone_setup import format_pocket_clone_error, is_pocket_clone_access_error

            message = str(exc)
            if is_pocket_clone_access_error(message):
                raise RuntimeError(format_pocket_clone_error(message)) from exc
            raise RuntimeError(f"Pocket TTS failed to initialize: {exc}") from exc

    async def preload(self) -> None:
        """Load model/voice and run a tiny discarded synth for first-speak latency."""

        def _warm() -> None:
            self._ensure_model()
            self._ensure_voice_state()
            list(self._iter_chunks_sync("Hi."))

        await asyncio.to_thread(_warm)
