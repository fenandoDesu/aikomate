from __future__ import annotations

from abc import ABC, abstractmethod
from dataclasses import dataclass
from typing import AsyncIterator, Optional

import numpy as np


@dataclass
class SpeakChunk:
    """One TTS segment with audio and optional phoneme string."""

    text: str
    audio: np.ndarray  # float32 mono, target sample rate
    sample_rate: int
    phonemes: str = ""
    graphemes: str = ""


class TTSEngine(ABC):
    name: str = "base"

    @abstractmethod
    async def speak_stream(self, text: str) -> AsyncIterator[SpeakChunk]:
        raise NotImplementedError
        if False:  # noqa: SIM223
            yield SpeakChunk(text="", audio=np.zeros(0, dtype=np.float32), sample_rate=44100)

    async def validate(self) -> None:
        return None

    async def preload(self) -> None:
        """
        Best-effort warm so the first real speak is not cold.
        Default: no-op. Engines may load models / run a tiny discarded synth.
        """
        return None
