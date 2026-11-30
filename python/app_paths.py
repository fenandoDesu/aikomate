"""Resolve one writable application profile across backend components."""
from __future__ import annotations

import os
import sys
from pathlib import Path

APP_DATA_NAME = "AikoMateOpenSource"


def get_user_data_dir() -> Path:
    """Prefer Electron's exact profile; standalone tools follow host conventions."""
    configured = os.getenv("AIKOMATE_USER_DATA_DIR", "").strip()
    if configured:
        return Path(configured).expanduser().resolve()
    if sys.platform == "win32":
        base = Path(os.getenv("APPDATA") or (Path.home() / "AppData" / "Roaming"))
    elif sys.platform == "darwin":
        base = Path.home() / "Library" / "Application Support"
    else:
        base = Path(os.getenv("XDG_DATA_HOME") or (Path.home() / ".local" / "share"))
    return base / APP_DATA_NAME
