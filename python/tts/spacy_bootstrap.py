"""Check the locally installed English model before misaki loads it."""

import importlib.metadata


def ensure_spacy_en_core_web_sm() -> None:
    from local.tts_setup import ensure_tts_packages_path

    ensure_tts_packages_path()
    try:
        importlib.metadata.distribution("en_core_web_sm")
    except importlib.metadata.PackageNotFoundError as error:
        raise RuntimeError(
            "Install the en_core_web_sm model in the app’s Python environment "
            "to use English Kokoro speech. See the README for setup."
        ) from error
