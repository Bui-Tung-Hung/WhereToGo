"""Sao lưu cục bộ cho bản tự host: cơ sở dữ liệu và thư mục ảnh.

- Sao lưu DB (`pg_dump` dạng custom, chạy trong container Postgres) và thư mục
  ảnh của Supabase Storage ra một thư mục riêng; mỗi lần chạy tạo một thư mục
  con đặt tên theo thời điểm chạy.
- Giữ N bản mới nhất, xoá các bản cũ hơn.
- Chạy bằng `python3 -m wheretogo_jobs.local_backup --backup-root ... --storage-dir ...`
  với thư mục làm việc là `jobs/` (xem `selfhost/systemd/wheretogo-backup.service`).

Chỉ dùng thư viện chuẩn của Python 3.10+, để laptop không cần cài thêm gói.
"""

from __future__ import annotations

import argparse
import json
import logging
import re
import shutil
import subprocess
import sys
from collections.abc import Callable, Iterable, Sequence
from dataclasses import dataclass
from datetime import datetime
from pathlib import Path
from typing import BinaryIO

logger = logging.getLogger(__name__)

BACKUP_NAME_FORMAT = "%Y-%m-%d_%H%M%S"
PARTIAL_SUFFIX = ".partial"
PROGRESS_EVERY_FILES = 500

_BACKUP_NAME_PATTERN = re.compile(r"^\d{4}-\d{2}-\d{2}_\d{6}$")
_DB_DUMP_NAME = "db.dump"
_STORAGE_DIR_NAME = "storage"
_MANIFEST_NAME = "manifest.json"

CommandRunner = Callable[[list[str], BinaryIO], None]
"""Chạy một lệnh và ghi stdout của nó vào file nhị phân đã mở; lỗi thì ném exception."""


@dataclass(frozen=True)
class BackupConfig:
    """Cấu hình một lần sao lưu.

    Attributes:
        backup_root: Thư mục chứa các bản sao lưu (mỗi bản một thư mục con).
        storage_dir: Thư mục file của Supabase Storage (`volumes/storage`).
        db_container: Tên container Postgres của Supabase.
        db_user: Vai trò Postgres dùng để chạy `pg_dump`.
        keep: Số bản mới nhất được giữ lại (tối thiểu 1).
    """

    backup_root: Path
    storage_dir: Path
    db_container: str = "supabase-db"
    db_user: str = "supabase_admin"
    keep: int = 14


def run_command(args: list[str], output: BinaryIO) -> None:
    """Chạy lệnh `args`, ghi stdout vào `output`.

    Raises:
        subprocess.CalledProcessError: Lệnh trả mã lỗi khác 0.
    """
    subprocess.run(args, stdout=output, check=True)


def backup_dir_name(now: datetime) -> str:
    """Tên thư mục của bản sao lưu tạo lúc `now`, ví dụ `2026-12-08_030000`."""
    return now.strftime(BACKUP_NAME_FORMAT)


def select_expired(names: Iterable[str], keep: int) -> list[str]:
    """Chọn các bản sao lưu cũ cần xoá.

    Chỉ xét các tên đúng mẫu `YYYY-MM-DD_HHMMSS` (bỏ qua tên lạ và tên `.partial`).

    Args:
        names: Tên các thư mục con trong thư mục sao lưu.
        keep: Số bản mới nhất được giữ.

    Returns:
        Các tên cũ nhất vượt quá `keep`, sắp tăng dần.
    """
    backups = sorted(name for name in names if _BACKUP_NAME_PATTERN.fullmatch(name))
    excess = len(backups) - keep
    return backups[:excess] if excess > 0 else []


def dump_database(config: BackupConfig, target: Path, runner: CommandRunner) -> None:
    """Chạy `pg_dump` dạng custom trong container và ghi kết quả vào `target`.

    Raises:
        subprocess.CalledProcessError: `docker exec`/`pg_dump` lỗi (từ runner mặc định).
        RuntimeError: `pg_dump` không ghi ra byte nào.
    """
    args = [
        "docker",
        "exec",
        config.db_container,
        "pg_dump",
        "-h",
        "127.0.0.1",
        "-U",
        config.db_user,
        "-d",
        "postgres",
        "--format=custom",
    ]
    with target.open("wb") as output:
        runner(args, output)
    if target.stat().st_size == 0:
        raise RuntimeError("pg_dump produced an empty file")


def copy_storage(source: Path, target: Path) -> tuple[int, int]:
    """Chép toàn bộ thư mục ảnh `source` sang `target` (giữ thời gian sửa và thuộc tính file).

    Ghi log `backup_progress` sau mỗi `PROGRESS_EVERY_FILES` (500) file.

    Returns:
        `(số file, tổng số byte)` đã chép.
    """
    file_count = 0
    byte_count = 0

    def _copy_and_count(src: str, dst: str) -> object:
        nonlocal file_count, byte_count
        result = shutil.copy2(src, dst)
        file_count += 1
        byte_count += Path(src).stat().st_size
        if file_count % PROGRESS_EVERY_FILES == 0:
            logger.info("backup_progress files=%d bytes=%d", file_count, byte_count)
        return result

    shutil.copytree(source, target, copy_function=_copy_and_count)
    return file_count, byte_count


def _remove_partial_backups(backup_root: Path) -> None:
    """Xoá các thư mục `.partial` còn sót từ lần chạy lỗi trước."""
    for leftover in sorted(backup_root.glob(f"*{PARTIAL_SUFFIX}")):
        if leftover.is_dir():
            shutil.rmtree(leftover)
            logger.info("backup_partial_removed path=%s", leftover)


def _prune_expired(backup_root: Path, keep: int) -> None:
    """Xoá các bản sao lưu cũ vượt quá `keep`."""
    names = [entry.name for entry in backup_root.iterdir() if entry.is_dir()]
    for name in select_expired(names, keep):
        shutil.rmtree(backup_root / name)
        logger.info("backup_pruned name=%s", name)


def run_backup(config: BackupConfig, now: datetime, runner: CommandRunner = run_command) -> Path:
    """Tạo một bản sao lưu đầy đủ rồi xoá các bản cũ.

    Thứ tự: dọn `.partial` cũ → tạo `<tên>.partial` → dump DB (`db.dump`) → chép
    ảnh (`storage/`) → ghi `manifest.json` → đổi tên bỏ `.partial` → xoá bản cũ.
    Lỗi ở bất kỳ bước nào làm exception bay ra; thư mục `.partial` được giữ lại
    để lần chạy sau dọn.

    Args:
        config: Cấu hình sao lưu.
        now: Thời điểm chạy, dùng đặt tên thư mục và ghi vào manifest.
        runner: Hàm chạy lệnh (thay bằng bản giả trong test).

    Returns:
        Đường dẫn thư mục bản sao lưu vừa tạo.
    """
    config.backup_root.mkdir(parents=True, exist_ok=True)
    _remove_partial_backups(config.backup_root)

    name = backup_dir_name(now)
    partial_dir = config.backup_root / f"{name}{PARTIAL_SUFFIX}"
    partial_dir.mkdir()

    db_dump = partial_dir / _DB_DUMP_NAME
    dump_database(config, db_dump, runner)
    storage_files, storage_bytes = copy_storage(config.storage_dir, partial_dir / _STORAGE_DIR_NAME)

    manifest = {
        "created_at": now.isoformat(),
        "db_dump_bytes": db_dump.stat().st_size,
        "storage_files": storage_files,
        "storage_bytes": storage_bytes,
    }
    (partial_dir / _MANIFEST_NAME).write_text(json.dumps(manifest, indent=2), encoding="utf-8")

    final_dir = config.backup_root / name
    partial_dir.rename(final_dir)

    _prune_expired(config.backup_root, config.keep)

    logger.info(
        "backup_done path=%s db_dump_bytes=%d storage_files=%d storage_bytes=%d",
        final_dir,
        manifest["db_dump_bytes"],
        storage_files,
        storage_bytes,
    )
    return final_dir


def _positive_int(value: str) -> int:
    """Kiểu `argparse` cho số nguyên từ 1 trở lên."""
    number = int(value)
    if number < 1:
        raise argparse.ArgumentTypeError("must be at least 1")
    return number


def main(argv: Sequence[str] | None = None) -> int:
    """Điểm vào dòng lệnh.

    Returns:
        0 khi sao lưu thành công, 1 khi lỗi (đã ghi log `backup_failed` kèm stack trace).
    """
    parser = argparse.ArgumentParser(description="Sao lưu DB và ảnh của WhereToGo tự host.")
    parser.add_argument("--backup-root", type=Path, required=True)
    parser.add_argument("--storage-dir", type=Path, required=True)
    parser.add_argument("--db-container", default=BackupConfig.db_container)
    parser.add_argument("--db-user", default=BackupConfig.db_user)
    parser.add_argument("--keep", type=_positive_int, default=BackupConfig.keep)
    args = parser.parse_args(argv)

    logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(message)s")
    config = BackupConfig(
        backup_root=args.backup_root,
        storage_dir=args.storage_dir,
        db_container=args.db_container,
        db_user=args.db_user,
        keep=args.keep,
    )
    try:
        run_backup(config, datetime.now())
    except Exception:
        logger.exception("backup_failed")
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
