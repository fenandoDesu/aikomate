"""Optional user-installed speech packages; no automatic pip execution."""

import sys
from app_paths import get_user_data_dir


def get_tts_packages_dir():
    return get_user_data_dir() / "tts-packages"


def ensure_tts_packages_path():
    directory = get_tts_packages_dir()
    if directory.exists() and str(directory) not in sys.path:
        sys.path.insert(0, str(directory))
