"""Optional speech engines run locally; no hosted speech credentials are used."""


def resolve_tts_engine_name(config=None):
    engine = str(((config or {}).get("tts") or {}).get("engine") or "none")
    if engine not in {"none", "kokoro", "pocket"}:
        raise ValueError("Only local speech engines are supported.")
    return engine


def get_tts_engine(config=None, *, target_sample_rate=44100):
    config = config or {}
    settings = config.get("tts") or {}
    engine = resolve_tts_engine_name(config)
    if engine == "kokoro":
        from .kokoro_tts import KokoroTTS

        cfg = settings.get("kokoro") or {}
        return KokoroTTS(
            voice=cfg.get("voice", "af_heart"),
            language=cfg.get("language", "en"),
            speed=cfg.get("speed", 1),
            target_sample_rate=target_sample_rate,
        )
    if engine == "pocket":
        from .pocket_tts import PocketTTS

        cfg = settings.get("pocket") or {}
        return PocketTTS(
            voice=cfg.get("voice", "alba"),
            language=cfg.get("language", "en"),
            target_sample_rate=target_sample_rate,
        )
    raise ValueError("Enable a local speech engine in settings first.")
