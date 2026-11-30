"""Ensure espeakng_loader can find espeak-ng-data (and the native lib).

Frozen Python builds can ship espeakng_loader's Python module under
_MEIPASS without the adjacent espeak-ng-data directory. Kokoro/misaki then fail
with: RuntimeError('data path not exists at .../espeakng_loader/espeak-ng-data').

Call ensure_espeakng_ready() before importing kokoro/misaki.
"""

from __future__ import annotations

import os
import platform
import shutil
import sys
from pathlib import Path

_BOOTSTRAPPED = False
_REQUIRED_DATA_FILES = ("phontab", "phondata-manifest")
_STAGED_DATA_DIR: Path | None = None
_STAGED_LIB_PATH: Path | None = None


def _library_name() -> str:
    system = platform.system()
    if system == "Windows":
        return "espeak-ng.dll"
    if system == "Linux":
        return "libespeak-ng.so"
    return "libespeak-ng.dylib"


def _is_valid_data_dir(path: Path | None) -> bool:
    if path is None or not path.is_dir():
        return False
    return all((path / name).is_file() for name in _REQUIRED_DATA_FILES)


def _is_readable_file(path: Path | None) -> bool:
    return bool(path and path.is_file() and os.access(path, os.R_OK))


def _candidate_package_dirs() -> list[Path]:
    dirs: list[Path] = []
    seen: set[str] = set()

    def add(path: Path | None) -> None:
        if path is None:
            return
        key = str(path)
        if key in seen:
            return
        seen.add(key)
        dirs.append(path)

    try:
        from local.tts_setup import get_tts_packages_dir

        add(get_tts_packages_dir() / "espeakng_loader")
    except Exception:
        pass

    if getattr(sys, "frozen", False):
        meipass = getattr(sys, "_MEIPASS", None)
        if meipass:
            add(Path(meipass) / "espeakng_loader")
        add(Path(sys.executable).resolve().parent / "espeakng_loader")
        add(Path(sys.executable).resolve().parent / "_internal" / "espeakng_loader")

    for entry in list(sys.path):
        if not entry:
            continue
        add(Path(entry) / "espeakng_loader")

    try:
        import espeakng_loader

        add(Path(espeakng_loader.__file__).resolve().parent)
    except Exception:
        pass

    return dirs


def find_espeakng_data_dir() -> Path | None:
    for pkg in _candidate_package_dirs():
        data = pkg / "espeak-ng-data"
        if _is_valid_data_dir(data):
            return data
    return None


def find_espeakng_library_path(data_dir: Path | None = None) -> Path | None:
    lib_name = _library_name()
    pkg_dirs: list[Path] = []
    if data_dir is not None:
        pkg_dirs.append(data_dir.parent)
    pkg_dirs.extend(_candidate_package_dirs())

    seen: set[str] = set()
    for pkg in pkg_dirs:
        key = str(pkg)
        if key in seen:
            continue
        seen.add(key)
        candidate = pkg / lib_name
        if candidate.is_file():
            return candidate
        # Linux wheels sometimes only ship the soname symlink variants.
        if platform.system() == "Linux":
            for alt in sorted(pkg.glob("libespeak-ng.so*")):
                if alt.is_file():
                    return alt
        if platform.system() == "Darwin":
            for alt in sorted(pkg.glob("libespeak-ng*.dylib")):
                if alt.is_file():
                    return alt
    return None


def espeakng_runtime_ready() -> bool:
    data = find_espeakng_data_dir()
    if data is None:
        return False
    # Library is required on all platforms Kokoro uses via espeakng_loader.
    return find_espeakng_library_path(data) is not None


def _candidate_report_lines() -> list[str]:
    lines: list[str] = []
    for pkg in _candidate_package_dirs():
        data = pkg / "espeak-ng-data"
        lib = find_espeakng_library_path(data if data.is_dir() else None)
        status = [
            f"pkg={pkg}",
            f"data_exists={data.is_dir()}",
            f"data_valid={_is_valid_data_dir(data)}",
            "required="
            + ",".join(
                f"{name}:{(data / name).is_file() if data.is_dir() else False}"
                for name in _REQUIRED_DATA_FILES
            ),
            f"lib={lib if lib else '(missing)'}",
            f"lib_readable={_is_readable_file(lib)}",
        ]
        lines.append(" | ".join(status))
    return lines


def _log_probe(selected_data: Path | None = None, selected_lib: Path | None = None) -> None:
    packaged = bool(getattr(sys, "frozen", False))
    executable = Path(sys.executable).resolve()
    meipass = getattr(sys, "_MEIPASS", None)
    print(
        "[tts] espeak-ng probe: "
        f"packaged={packaged} platform={platform.system()} executable={executable} "
        f"meipass={meipass or '(none)'} selected_data={selected_data or '(none)'} "
        f"selected_lib={selected_lib or '(none)'}",
        flush=True,
    )
    for line in _candidate_report_lines():
        print(f"[tts] espeak-ng candidate: {line}", flush=True)


def missing_espeak_user_message() -> str:
    return (
        "Kokoro's speech resources are missing from this AikoMate installation. "
        "Install eSpeak NG in your Python environment or select another voice engine."
    )


def _copy_file_if_needed(src: Path, dest: Path) -> None:
    dest.parent.mkdir(parents=True, exist_ok=True)
    try:
        if src.resolve() == dest.resolve():
            return
    except OSError:
        pass
    if dest.is_file():
        try:
            if dest.stat().st_size == src.stat().st_size:
                return
        except OSError:
            pass
    shutil.copy2(src, dest)


def _mirror_dir(src: Path, dest: Path) -> None:
    try:
        if src.resolve() == dest.resolve():
            return
    except OSError:
        pass
    dest.mkdir(parents=True, exist_ok=True)
    for item in src.iterdir():
        target = dest / item.name
        if item.is_dir():
            _mirror_dir(item, target)
        elif item.is_file():
            _copy_file_if_needed(item, target)


def _stage_user_espeak_runtime(data_dir: Path, lib_path: Path) -> tuple[Path, Path]:
    """
    Copy lib + espeak-ng-data into a writable user dir.

    Frozen bundles are often read-only. Native espeak also looks for
    phontab *next to the dylib* when phonemizer passes a null data path, which
    is why logs show ``espeakng_loader//phontab``. Staging both layouts
    (package root + espeak-ng-data/) makes either lookup work.
    """
    try:
        from local.tts_setup import get_tts_packages_dir

        dest_pkg = get_tts_packages_dir() / "espeakng_loader"
    except Exception:
        return data_dir, lib_path

    dest_pkg.mkdir(parents=True, exist_ok=True)
    dest_lib = dest_pkg / lib_path.name
    dest_data = dest_pkg / "espeak-ng-data"
    try:
        _copy_file_if_needed(lib_path, dest_lib)
        _mirror_dir(data_dir, dest_data)
        # Native lookup relative to the library directory.
        _mirror_dir(data_dir, dest_pkg)
        if _is_valid_data_dir(dest_data) and _is_readable_file(dest_lib):
            print(f"[tts] espeak-ng staged into {dest_pkg}", flush=True)
            return dest_data, dest_lib
    except Exception as exc:
        print(f"[tts] espeak-ng stage failed (using bundled paths): {exc}", flush=True)
    return data_dir, lib_path


def apply_espeak_wrappers(
    data_dir: Path | None = None,
    lib_path: Path | None = None,
) -> None:
    """Point phonemizer/misaki EspeakWrapper at the resolved data+lib paths."""
    data = data_dir or _STAGED_DATA_DIR
    lib = lib_path or _STAGED_LIB_PATH
    if data is None or lib is None:
        return
    data_str = str(data)
    lib_str = str(lib)
    for mod_name in ("misaki.espeak", "phonemizer.backend.espeak.wrapper"):
        mod = sys.modules.get(mod_name)
        if mod is None:
            continue
        wrapper = getattr(mod, "EspeakWrapper", None)
        if wrapper is None:
            continue
        try:
            if hasattr(wrapper, "set_library"):
                wrapper.set_library(lib_str)
            elif hasattr(wrapper, "set_library_path"):
                wrapper.set_library_path(lib_str)
            elif hasattr(wrapper, "library_path"):
                wrapper.library_path = lib_str
            if hasattr(wrapper, "set_data_path"):
                wrapper.set_data_path(data_str)
            if hasattr(wrapper, "data_path"):
                wrapper.data_path = data_str
            if hasattr(wrapper, "_ESPEAK_DATA_PATH"):
                wrapper._ESPEAK_DATA_PATH = data_str
        except Exception as exc:
            print(f"[tts] failed to patch {mod_name} EspeakWrapper: {exc}", flush=True)


def ensure_espeakng_ready(*, load_native: bool = True) -> Path:
    """
    Make espeakng_loader.get_data_path() / get_library_path() return valid paths.

    Returns the resolved espeak-ng-data directory.
    Raises RuntimeError with a user-actionable message when data cannot be found.

    load_native: when False, only stage files and set env vars. Skip loading
    libespeak-ng — that native init has crashed frozen backends during warmup.
    """
    global _BOOTSTRAPPED, _STAGED_DATA_DIR, _STAGED_LIB_PATH

    try:
        from local.tts_setup import ensure_tts_packages_path

        ensure_tts_packages_path()
    except Exception:
        pass

    data_dir = find_espeakng_data_dir()
    if data_dir is None:
        _log_probe()
        raise RuntimeError(
            missing_espeak_user_message()
        )

    lib_path = find_espeakng_library_path(data_dir)
    if lib_path is None:
        _log_probe(selected_data=data_dir)
        raise RuntimeError(
            missing_espeak_user_message()
        )

    data_dir, lib_path = _stage_user_espeak_runtime(data_dir, lib_path)
    _STAGED_DATA_DIR = data_dir
    _STAGED_LIB_PATH = lib_path

    data_str = str(data_dir)
    lib_str = str(lib_path)
    lib_dir = str(lib_path.parent)

    os.environ["PHONEMIZER_ESPEAK_LIBRARY"] = lib_str
    os.environ["PHONEMIZER_ESPEAK_DATA_PATH"] = data_str
    os.environ["ESPEAK_DATA_PATH"] = data_str
    os.environ["ESPEAKNG_DATA_PATH"] = data_str

    try:
        import espeakng_loader

        espeakng_loader.get_data_path = lambda: data_str  # type: ignore[assignment]
        espeakng_loader.get_library_path = lambda: lib_str  # type: ignore[assignment]
    except Exception:
        pass

    if not load_native:
        if not _BOOTSTRAPPED:
            _log_probe(selected_data=data_dir, selected_lib=lib_path)
        return data_dir

    if platform.system() == "Windows":
        try:
            os.add_dll_directory(lib_dir)
        except (AttributeError, FileNotFoundError, OSError):
            pass
    try:
        import espeakng_loader

        espeakng_loader.make_library_available()
    except Exception:
        pass

    apply_espeak_wrappers(data_dir, lib_path)

    if not _BOOTSTRAPPED:
        _BOOTSTRAPPED = True
        _log_probe(selected_data=data_dir, selected_lib=lib_path)
    return data_dir
