"""Tests for `wheretogo_jobs.local_backup` (no Docker: the command runner is faked)."""

from __future__ import annotations

import json
import subprocess
from datetime import datetime
from pathlib import Path
from typing import BinaryIO

import pytest

from wheretogo_jobs.local_backup import BackupConfig, run_backup, select_expired

_NOW = datetime(2026, 12, 8, 3, 0, 0)
_NOW_NAME = "2026-12-08_030000"
_FAKE_DUMP = b"PGDMP-fake"


def _fake_runner(args: list[str], output: BinaryIO) -> None:
    output.write(_FAKE_DUMP)


def _empty_runner(args: list[str], output: BinaryIO) -> None:
    return None


def _failing_runner(args: list[str], output: BinaryIO) -> None:
    raise subprocess.CalledProcessError(returncode=1, cmd=args)


def _make_storage(root: Path) -> Path:
    """A storage dir with 2 sub-directories and 3 files (sizes 3 + 5 + 7 bytes)."""
    storage = root / "storage-src"
    (storage / "a").mkdir(parents=True)
    (storage / "b").mkdir()
    (storage / "a" / "one.jpg").write_bytes(b"one")
    (storage / "a" / "two.jpg").write_bytes(b"two-2")
    (storage / "b" / "three.jpg").write_bytes(b"three-3")
    return storage


def _config(tmp_path: Path, keep: int = 14) -> BackupConfig:
    return BackupConfig(
        backup_root=tmp_path / "backups",
        storage_dir=_make_storage(tmp_path),
        keep=keep,
    )


def _dir_names(root: Path) -> list[str]:
    return sorted(entry.name for entry in root.iterdir() if entry.is_dir())


def test_select_expired_keeps_newest_and_ignores_other_names() -> None:
    names = [
        "2026-12-04_030000",
        "notes",
        "2026-12-01_030000",
        "2026-12-07_030000.partial",
        "2026-12-03_030000",
        "2026-12-02_030000",
    ]

    assert select_expired(names, keep=2) == ["2026-12-01_030000", "2026-12-02_030000"]


def test_run_backup_writes_dump_storage_and_manifest(tmp_path: Path) -> None:
    config = _config(tmp_path)

    result = run_backup(config, _NOW, runner=_fake_runner)

    assert result == config.backup_root / _NOW_NAME
    assert _dir_names(config.backup_root) == [_NOW_NAME]
    assert (result / "db.dump").read_bytes() == _FAKE_DUMP
    copied = sorted(p.relative_to(result / "storage").as_posix() for p in result.rglob("*.jpg"))
    assert copied == ["a/one.jpg", "a/two.jpg", "b/three.jpg"]
    manifest = json.loads((result / "manifest.json").read_text(encoding="utf-8"))
    assert manifest["db_dump_bytes"] == len(_FAKE_DUMP)
    assert manifest["storage_files"] == 3
    assert manifest["storage_bytes"] == 3 + 5 + 7
    assert not list(config.backup_root.glob("*.partial"))


def test_run_backup_reraises_runner_error_without_final_dir(tmp_path: Path) -> None:
    config = _config(tmp_path)

    with pytest.raises(subprocess.CalledProcessError):
        run_backup(config, _NOW, runner=_failing_runner)

    assert not (config.backup_root / _NOW_NAME).exists()


def test_run_backup_removes_leftover_partial_dir(tmp_path: Path) -> None:
    config = _config(tmp_path)
    leftover = config.backup_root / "2026-12-07_030000.partial"
    leftover.mkdir(parents=True)
    (leftover / "db.dump").write_bytes(b"half")

    run_backup(config, _NOW, runner=_fake_runner)

    assert not leftover.exists()
    assert _dir_names(config.backup_root) == [_NOW_NAME]


def test_run_backup_prunes_to_keep_newest(tmp_path: Path) -> None:
    config = _config(tmp_path, keep=2)
    for name in ["2026-12-05_030000", "2026-12-06_030000", "2026-12-07_030000"]:
        (config.backup_root / name).mkdir(parents=True)

    run_backup(config, _NOW, runner=_fake_runner)

    assert _dir_names(config.backup_root) == ["2026-12-07_030000", _NOW_NAME]


def test_run_backup_rejects_empty_dump(tmp_path: Path) -> None:
    config = _config(tmp_path)

    with pytest.raises(RuntimeError, match="empty"):
        run_backup(config, _NOW, runner=_empty_runner)
