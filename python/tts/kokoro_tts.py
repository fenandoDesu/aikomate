from __future__ import annotations

import asyncio
import importlib.util
import threading
import warnings
from typing import AsyncIterator

import numpy as np

from .base import SpeakChunk, TTSEngine

KOKORO_NATIVE_SR = 24000
_KOKORO_SPEAK_LOCK = threading.RLock()

# Map app language codes to Kokoro lang_code.
LANG_CODE_MAP = {
    "en": "a",
    "en-us": "a",
    "en-gb": "b",
    "ja": "j",
    "zh": "z",
    "zh-cn": "z",
    "fr": "f",
    "es": "e",
    "es-es": "e",
    "es-419": "e",
    "pt": "p",
    "pt-br": "p",
    "pt-pt": "p",
    "it": "i",
    "hi": "h",
}

# Map app language codes to Pocket TTS model language ids.
POCKET_LANGUAGE_MAP = {
    "en": "english",
    "en-us": "english",
    "en-gb": "english",
    "english": "english",
    "fr": "french_24l",
    "french": "french_24l",
    "french_24l": "french_24l",
    "de": "german_24l",
    "german": "german_24l",
    "german_24l": "german_24l",
    "pt": "portuguese",
    "pt-br": "portuguese",
    "pt-pt": "portuguese",
    "portuguese": "portuguese",
    "it": "italian",
    "italian": "italian",
    "es": "spanish_24l",
    "es-es": "spanish_24l",
    "es-419": "spanish_24l",
    "spanish": "spanish_24l",
    "spanish_24l": "spanish_24l",
}

POCKET_SUPPORTED_LANGUAGE_IDS = frozenset(POCKET_LANGUAGE_MAP.values())

# Languages users often pick from UI / OS locale that Pocket cannot speak.
POCKET_UNSUPPORTED_LANGUAGE_HINTS = frozenset(
    {
        "ja",
        "jp",
        "jpn",
        "japanese",
        "zh",
        "zh-cn",
        "zh-tw",
        "chinese",
        "hi",
        "hindi",
        "ko",
        "korean",
        "ru",
        "russian",
        "ar",
        "arabic",
    }
)


def pocket_language_id(language: str | None) -> str:
    key = str(language or "en").strip().lower() or "en"
    mapped = POCKET_LANGUAGE_MAP.get(key)
    if mapped:
        return mapped
    # Unknown / unsupported codes (e.g. ja) → English model so Local AI still works.
    if key in POCKET_UNSUPPORTED_LANGUAGE_HINTS or key not in POCKET_SUPPORTED_LANGUAGE_IDS:
        return "english"
    return "english"


def pocket_language_unsupported_reason(language: str | None) -> str | None:
    key = str(language or "en").strip().lower() or "en"
    if key in POCKET_LANGUAGE_MAP:
        return None
    if key in POCKET_UNSUPPORTED_LANGUAGE_HINTS:
        return (
            f"Pocket TTS does not support speech language {key!r}. "
            "Use English (or another Pocket language), or switch to Kokoro for Japanese/Chinese."
        )
    return None


def pyopenjtalk_ready() -> bool:
    return importlib.util.find_spec("pyopenjtalk") is not None


def missing_pyopenjtalk_user_message() -> str:
    return (
        "Japanese Kokoro needs the pyopenjtalk package, which is missing from this "
        "AikoMate install. Switch speech language to English, or use Pocket TTS for "
        "English/European languages. To speak Japanese with Kokoro, install/repair "
        "Kokoro from Local AI settings after a backend update that includes pyopenjtalk."
    )


def resample_audio(audio: np.ndarray, src_sr: int, dst_sr: int) -> np.ndarray:
    """Simple linear resample; good enough for lip-sync playback."""
    if src_sr == dst_sr:
        return np.asarray(audio, dtype=np.float32)
    samples = np.asarray(audio, dtype=np.float32).reshape(-1)
    if samples.size == 0:
        return samples
    duration = samples.size / float(src_sr)
    dst_len = max(1, int(round(duration * dst_sr)))
    x_old = np.linspace(0.0, 1.0, num=samples.size, endpoint=False)
    x_new = np.linspace(0.0, 1.0, num=dst_len, endpoint=False)
    return np.interp(x_new, x_old, samples).astype(np.float32)


class KokoroTTS(TTSEngine):
    name = "kokoro"

    def __init__(
        self,
        *,
        voice: str = "af_heart",
        speed: float = 1.0,
        language: str = "en",
        target_sample_rate: int = 44100,
    ):
        self.voice = str(voice or "af_heart").strip() or "af_heart"
        self.speed = float(speed) if speed else 1.0
        self.language = str(language or "en").strip().lower() or "en"
        self.target_sample_rate = int(target_sample_rate) or 44100
        self._pipeline = None
        self._pipeline_lang = None

    def _lang_code(self) -> str:
        return LANG_CODE_MAP.get(self.language, "a")

    def _ensure_pipeline(self):
        from local.tts_setup import ensure_tts_packages_path
        ensure_tts_packages_path()
        with _KOKORO_SPEAK_LOCK:
            lang = self._lang_code()
            if self._pipeline is not None and self._pipeline_lang == lang:
                return self._pipeline
            # Japanese G2P needs pyopenjtalk (misaki[ja]). Fail early with a clear
            # message instead of a raw ModuleNotFoundError during KPipeline init.
            if lang == "j" and not pyopenjtalk_ready():
                raise RuntimeError(missing_pyopenjtalk_user_message())
            try:
                from tts.espeak_bootstrap import apply_espeak_wrappers, ensure_espeakng_ready
                from tts.spacy_bootstrap import ensure_spacy_en_core_web_sm

                ensure_espeakng_ready()
                if lang in {"a", "b"}:
                    ensure_spacy_en_core_web_sm()
                from kokoro import KPipeline

                apply_espeak_wrappers()
            except ImportError as exc:
                from local.runtime_packages import missing_package_message
                missing = str(exc)
                if "pyopenjtalk" in missing.lower():
                    raise RuntimeError(missing_pyopenjtalk_user_message()) from exc
                raise RuntimeError(
                    missing_package_message("Kokoro TTS", exc)
                ) from exc
            try:
                with warnings.catch_warnings():
                    warnings.filterwarnings(
                        "ignore",
                        message="dropout option adds dropout after all but last recurrent layer*",
                        category=UserWarning,
                    )
                    warnings.filterwarnings(
                        "ignore",
                        message=".*weight_norm.*deprecated.*",
                        category=FutureWarning,
                    )
                    self._pipeline = KPipeline(lang_code=lang, repo_id="hexgrad/Kokoro-82M")
            except Exception as exc:
                if "pyopenjtalk" in str(exc).lower():
                    raise RuntimeError(missing_pyopenjtalk_user_message()) from exc
                raise RuntimeError(f"Kokoro TTS failed to initialize: {exc}") from exc
            self._pipeline_lang = lang
            return self._pipeline

    def _generate_sync(self, text: str) -> list[SpeakChunk]:
        return list(self._iter_chunks_sync(text))

    def _iter_chunks_sync(self, text: str):
        with _KOKORO_SPEAK_LOCK:
            pipeline = self._ensure_pipeline()
            try:
                generator = pipeline(
                    text,
                    voice=self.voice,
                    speed=self.speed,
                    split_pattern=r"\n+",
                )
                for _i, (gs, ps, audio) in enumerate(generator):
                    arr = np.asarray(audio, dtype=np.float32).reshape(-1)
                    if arr.size == 0:
                        continue
                    resampled = resample_audio(arr, KOKORO_NATIVE_SR, self.target_sample_rate)
                    yield SpeakChunk(
                        text=str(gs or text or ""),
                        audio=resampled,
                        sample_rate=self.target_sample_rate,
                        phonemes=str(ps or ""),
                        graphemes=str(gs or ""),
                    )
            except Exception as exc:
                raise RuntimeError(f"Kokoro TTS failed: {exc}") from exc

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
        # File/import checks only. Never load libespeak or KPipeline during
        # warmup — native espeak has crashed the frozen backend (and with it,
        # local chat).
        def _check() -> None:
            if self._lang_code() == "j" and not pyopenjtalk_ready():
                raise RuntimeError(missing_pyopenjtalk_user_message())
            from tts.espeak_bootstrap import (
                espeakng_runtime_ready,
                ensure_espeakng_ready,
                missing_espeak_user_message,
            )
            from tts.spacy_bootstrap import ensure_spacy_en_core_web_sm

            ensure_espeakng_ready(load_native=False)
            if not espeakng_runtime_ready():
                raise RuntimeError(missing_espeak_user_message())
            if self._lang_code() in {"a", "b"}:
                ensure_spacy_en_core_web_sm()
            if importlib.util.find_spec("kokoro") is None:
                raise RuntimeError(
                    "Kokoro TTS is not installed. See the README for optional speech setup."
                )

        try:
            await asyncio.to_thread(_check)
        except RuntimeError:
            raise
        except Exception as exc:
            raise RuntimeError(f"Kokoro TTS failed to initialize: {exc}") from exc

    async def preload(self) -> None:
        """
        Load KPipeline + espeak and run a tiny discarded synth so the first
        real group/1:1 line does not pay cold-start latency.
        Safe to call repeatedly; failures are left to the caller.
        """
        def _warm() -> None:
            from tts.espeak_bootstrap import ensure_espeakng_ready

            # Native load is intentional here — this is the real speak path warm.
            ensure_espeakng_ready(load_native=True)
            self._ensure_pipeline()
            # One short utterance forces voice tensors / first-forward cost.
            list(self._iter_chunks_sync("Hi."))

        await asyncio.to_thread(_warm)
