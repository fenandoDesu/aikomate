"""Shared checks for optional packages in the backend's actual Python runtime."""
from __future__ import annotations

import importlib
import importlib.metadata as metadata
import importlib.util
import json
import platform
import subprocess
import sys


def module_available(name: str) -> bool:
    try:
        return importlib.util.find_spec(name) is not None
    except (ImportError, AttributeError, ValueError):
        return False


def missing_requirements(distribution_name: str) -> list[str]:
    """Inspect installed metadata recursively, including version constraints and markers.

    No engine/native imports here: probing a broken native library must not crash
    the companion. Bundled packages without metadata are handled by runtime checks.
    """
    return _inspect_requirements(distribution_name)[0]


def installed_dependency_distributions(distribution_name: str) -> list[str]:
    """Metadata to bundle for the same dependency graph used by runtime repair."""
    return _inspect_requirements(distribution_name)[1]


def _inspect_requirements(distribution_name: str) -> tuple[list[str], list[str]]:
    try:
        from packaging.requirements import Requirement
    except ImportError:
        try:
            from pip._vendor.packaging.requirements import Requirement
        except ImportError:
            return ["packaging"], []
    root = Requirement(distribution_name)
    pending = [(root.name, frozenset(root.extras))]
    seen = set()
    missing = {}
    distributions = {}
    while pending:
        name, extras = pending.pop()
        identity = (name.casefold().replace("_", "-"), extras)
        if identity in seen:
            continue
        seen.add(identity)
        try:
            dist = metadata.distribution(name)
        except metadata.PackageNotFoundError:
            # The caller checks the root import separately. Some frozen packages
            # have code but no dist-info; absence of that metadata is not proof.
            continue
        distributions[dist.metadata.get("Name") or name] = None
        if name == root.name and root.specifier and not root.specifier.contains(dist.version, prereleases=True):
            missing[str(root)] = None
        for text in dist.requires or []:
            requirement = Requirement(text)
            if requirement.marker and not any(requirement.marker.evaluate({"extra": extra})
                                              for extra in extras or {""}):
                continue
            # This marker was evaluated for the runtime/parent extras above.
            # A standalone repair must not skip an extra-gated dependency.
            requirement.marker = None
            try:
                version = metadata.version(requirement.name)
            except metadata.PackageNotFoundError:
                # Frozen distributions can omit metadata while bundling code.
                # Check a module only when its import/distribution spelling agrees.
                if getattr(sys, "frozen", False) and module_available(requirement.name.replace("-", "_")):
                    continue
                missing[str(requirement)] = None
                continue
            if requirement.specifier and not requirement.specifier.contains(version, prereleases=True):
                missing[str(requirement)] = None
                continue
            pending.append((requirement.name, frozenset(requirement.extras)))
    return list(missing), list(distributions)


def interpreter_compatible(executable: str) -> bool:
    """Never install native wheels selected for a different interpreter/CPU."""
    try:
        result = subprocess.run([executable, "-c", "import sys,platform,json;print(json.dumps([list(sys.version_info[:2]),sys.implementation.name,platform.machine()]))"],
                                capture_output=True, text=True, timeout=8, check=False)
        version, implementation, machine = json.loads(result.stdout)
        normalize = lambda value: {"amd64": "x86_64", "aarch64": "arm64"}.get(value.lower(), value.lower())
        return (result.returncode == 0 and tuple(version) == sys.version_info[:2]
                and implementation == sys.implementation.name
                and normalize(machine) == normalize(platform.machine()))
    except (OSError, ValueError, TypeError, subprocess.SubprocessError):
        return False


def missing_package_message(engine: str, error: ImportError) -> str:
    dependency = getattr(error, "name", None)
    detail = f"Missing dependency: {dependency}." if dependency else str(error)
    return f"{engine} could not load. {detail} Open AI settings and repair its installation."
