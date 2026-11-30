from __future__ import annotations

import unittest

from local.phonemes import (
    _tokenize_text,
    _word_to_visemes,
    align_phonemes_to_audio,
    chunk_phonemes_by_durations,
    generate_viseme_phonemes,
    phoneme_timeline_end,
    scale_phonemes_to_duration,
)


class PhonemeGenerationTests(unittest.TestCase):
    def test_hello_visemes_collapsed(self):
        # H is not a direct consonant; API maps it to K.
        self.assertEqual(_word_to_visemes("hello"), ["K", "E", "L", "O"])

    def test_generate_viseme_phonemes_hello(self):
        phonemes = generate_viseme_phonemes("Hello")
        self.assertEqual([p["phoneme"] for p in phonemes], ["K", "E", "L", "O"])
        for item in phonemes:
            self.assertAlmostEqual(float(item["duration"]), 0.16, places=4)
        self.assertAlmostEqual(phoneme_timeline_end(phonemes), 0.64, places=4)

    def test_pause_tokens_keep_literal_phoneme(self):
        phonemes = generate_viseme_phonemes("Hi.")
        self.assertEqual(phonemes[-1]["phoneme"], ".")
        self.assertAlmostEqual(float(phonemes[-1]["duration"]), 0.64, places=4)

    def test_comma_becomes_short_pause(self):
        phonemes = generate_viseme_phonemes("Hi, there")
        pause_tokens = [p["phoneme"] for p in phonemes]
        self.assertIn(",,", pause_tokens)

    def test_scale_phonemes_to_duration(self):
        base = generate_viseme_phonemes("Hello")
        scaled = scale_phonemes_to_duration(base, 1.28)
        self.assertAlmostEqual(phoneme_timeline_end(scaled), 1.28, places=3)

    def test_chunk_phonemes_by_durations(self):
        phonemes = generate_viseme_phonemes("Hello")
        scaled = scale_phonemes_to_duration(phonemes, 1.0)
        grouped = chunk_phonemes_by_durations(scaled, [0.5, 0.5])
        self.assertEqual(len(grouped), 2)
        self.assertTrue(grouped[0])
        self.assertTrue(grouped[1])
        self.assertEqual(
            [p["phoneme"] for p in grouped[0]] + [p["phoneme"] for p in grouped[1]],
            ["K", "E", "L", "O"],
        )

    def test_align_phonemes_to_audio(self):
        phonemes = generate_viseme_phonemes("Hello")
        # 44100 Hz float32 mono: 44100 samples = 1 second -> 176400 bytes
        one_sec = b"\x00" * (44100 * 4)
        half_sec = b"\x00" * (22050 * 4)
        scaled, grouped = align_phonemes_to_audio(
            phonemes,
            [half_sec, half_sec],
            sample_rate=44100,
        )
        self.assertAlmostEqual(phoneme_timeline_end(scaled), 1.0, places=3)
        self.assertEqual(len(grouped), 2)
        self.assertEqual(len(grouped[0]) + len(grouped[1]), 4)

    def test_tokenize_respects_max_tokens(self):
        long_text = " ".join(["word"] * 500)
        tokens = _tokenize_text(long_text)
        self.assertLessEqual(len(tokens), 340)


if __name__ == "__main__":
    unittest.main()
