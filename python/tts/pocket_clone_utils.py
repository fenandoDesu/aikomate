from __future__ import annotations

import hashlib
import tempfile
from pathlib import Path

import numpy as np

from .kokoro_tts import resample_audio

MAX_CLONE_DURATION_SEC = 30.0


def is_safetensors_path(path: str) -> bool:
    return str(path or "").strip().lower().endswith(".safetensors")


def normalize_clone_paths(
    *,
    clone_path: str = "",
    clone_paths: list[str] | None = None,
) -> list[str]:
    ordered: list[str] = []
    seen: set[str] = set()

    def add(raw: str) -> None:
        text = str(raw or "").strip()
        if not text:
            return
        key = text.casefold()
        if key in seen:
            return
        seen.add(key)
        ordered.append(text)

    if clone_paths:
        for item in clone_paths:
            add(item)
    add(clone_path)
    return ordered


def filter_audio_sample_paths(paths: list[str]) -> list[str]:
    return [path for path in paths if path and not is_safetensors_path(path)]


def merge_voice_clone_samples(
    paths: list[str],
    *,
    output_dir: Path | None = None,
    max_duration_sec: float = MAX_CLONE_DURATION_SEC,
) -> str:
    cleaned = filter_audio_sample_paths(
        [str(path).strip() for path in paths if str(path).strip()]
    )
    if not cleaned:
        raise ValueError("At least one voice sample is required.")
    if len(cleaned) == 1:
        return cleaned[0]

    try:
        import soundfile as sf
    except ImportError as exc:
        raise RuntimeError(
            "soundfile is required to merge multiple voice samples for Pocket TTS cloning."
        ) from exc

    segments: list[np.ndarray] = []
    sample_rate: int | None = None
    for path in cleaned:
        data, sr = sf.read(path, always_2d=True)
        sr = int(sr)
        mono = np.asarray(data, dtype=np.float32).mean(axis=1)
        if sample_rate is None:
            sample_rate = sr
        elif sr != sample_rate:
            mono = resample_audio(mono, sr, sample_rate)
        segments.append(np.clip(np.nan_to_num(mono), -1.0, 1.0))

    if not segments or sample_rate is None:
        raise ValueError("Could not read any voice samples.")

    merged = np.concatenate(segments)
    max_samples = int(max_duration_sec * sample_rate)
    if merged.size > max_samples:
        merged = merged[:max_samples]

    out_dir = Path(output_dir or Path(tempfile.gettempdir()) / "aikomate_pocket_clones")
    out_dir.mkdir(parents=True, exist_ok=True)
    digest = hashlib.sha1("|".join(cleaned).encode("utf-8")).hexdigest()[:12]
    out_path = out_dir / f"merged-clone-{digest}.wav"
    sf.write(str(out_path), merged, sample_rate, subtype="PCM_16")
    return str(out_path)


def resolve_clone_source(
    *,
    clone_path: str = "",
    clone_paths: list[str] | None = None,
    work_dir: Path | None = None,
    prefer_safetensors: bool = True,
) -> str:
    """Resolve the path Pocket should condition on.

    For synthesis/playback, prefer an exported ``.safetensors`` voice when present
    (fast load). For encoding/export, pass ``prefer_safetensors=False`` so we always
    re-encode from audio samples — otherwise a stale clone file is copied and every
    "new" voice sounds identical.
    """
    paths = normalize_clone_paths(clone_path=clone_path, clone_paths=clone_paths)
    if not paths:
        return ""
    if prefer_safetensors:
        safetensors = [path for path in paths if is_safetensors_path(path)]
        if safetensors:
            return safetensors[0]
    audio_paths = filter_audio_sample_paths(paths)
    if not audio_paths:
        return ""
    if len(audio_paths) == 1:
        return audio_paths[0]
    return merge_voice_clone_samples(audio_paths, output_dir=work_dir)


def hash_clone_source(source: str) -> str:
    """Content-aware digest so re-cloning after sample edits gets a new file."""
    path = Path(str(source or "").strip())
    hasher = hashlib.sha1()
    hasher.update(str(path).encode("utf-8"))
    if path.is_file():
        hasher.update(b"\0")
        with path.open("rb") as handle:
            while True:
                chunk = handle.read(1024 * 1024)
                if not chunk:
                    break
                hasher.update(chunk)
            hasher.update(str(path.stat().st_size).encode("ascii"))
    return hasher.hexdigest()[:12]
