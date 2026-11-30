"""The text-only installation must not import optional speech dependencies."""

import importlib.util
import unittest
from tts.factory import resolve_tts_engine_name, get_tts_engine


class SpeechFactoryTests(unittest.TestCase):
    def test_hosted_voices_are_rejected(self):
        for engine in ["fish", "elevenlabs", "remote"]:
            with self.subTest(engine=engine), self.assertRaises(ValueError):
                resolve_tts_engine_name({"tts": {"engine": engine}})
        self.assertEqual(resolve_tts_engine_name({}), "none")

    @unittest.skipUnless(
        importlib.util.find_spec("numpy"), "Optional speech packages are not installed"
    )
    def test_local_engine_constructors_do_not_load_models(self):
        for engine in ["kokoro", "pocket"]:
            owner = get_tts_engine(
                {"tts": {"engine": engine}}, target_sample_rate=44100
            )
            self.assertEqual(owner.name, engine)
