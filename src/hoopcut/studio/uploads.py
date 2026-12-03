from pathlib import Path
import shutil
from threading import Lock
from uuid import UUID, uuid4

from ..pipeline import VIDEO_EXTENSIONS

MAX_UPLOAD = 2 * 1024**3
MAX_CHUNKS = 4096


def valid_id(value: object) -> bool:
    if not isinstance(value, str):
        return False
    try:
        return str(UUID(value)) == value
    except ValueError:
        return False


def video_name(value: object) -> str:
    if not isinstance(value, str):
        raise ValueError("请选择视频文件")
    filename = Path(value.replace("\\", "/")).name
    if filename.rsplit(".", 1)[-1].lower() not in VIDEO_EXTENSIONS or "." not in filename:
        raise ValueError("请选择受支持的视频格式")
    stem, extension = filename.rsplit(".", 1)
    stem = "".join(char for char in stem if char.isalnum() or char in " -_.").strip(" .")
    return f"{(stem or 'video')[:55]}.{extension.lower()}"


class Uploads:
    def __init__(self, data: Path):
        self.inputs = data / "uploads"
        self.chunks = data / "chunks"
        self.inputs.mkdir(parents=True, exist_ok=True)
        self.chunks.mkdir(parents=True, exist_ok=True)
        self.lock = Lock()

    def find(self, file_id: str) -> Path | None:
        return next((path for path in self.inputs.glob(f"{file_id}_*") if path.is_file()), None)

    def save(self, file):
        filename = video_name(file.filename)
        file_id = str(uuid4())
        target = self.inputs / f"{file_id}_{filename}"
        file.save(target)
        size = target.stat().st_size
        if not 0 < size <= MAX_UPLOAD:
            target.unlink(missing_ok=True)
            raise ValueError("视频文件为空或超过 2 GB")
        return file_id, filename, size

    def open(self, filename: str) -> str:
        filename = video_name(filename)
        file_id = str(uuid4())
        folder = self.chunks / file_id
        folder.mkdir()
        (folder / "filename").write_text(filename, encoding="utf-8")
        return file_id

    def save_part(self, file_id: str, index: int, file) -> None:
        with self.lock:
            folder = self.chunks / file_id
            if not folder.is_dir():
                raise FileNotFoundError("上传会话不存在")
            temporary = folder / "part.tmp"
            try:
                file.save(temporary)
                total = sum(
                    part.stat().st_size
                    for part in folder.iterdir() if part.name.isdecimal() and part.name != str(index)
                )
                if not temporary.stat().st_size or total + temporary.stat().st_size > MAX_UPLOAD:
                    raise ValueError("视频分块为空或累计大小超过 2 GB")
                temporary.replace(folder / str(index))
            finally:
                temporary.unlink(missing_ok=True)

    def complete(self, file_id: str, filename: str, count: int) -> tuple[str, int]:
        filename = video_name(filename)
        folder = self.chunks / file_id
        target = self.inputs / f"{file_id}_{filename}"
        with self.lock:
            if target.is_file():
                return filename, target.stat().st_size
            if not folder.is_dir():
                raise FileNotFoundError("上传会话不存在")
            if (folder / "filename").read_text(encoding="utf-8") != filename:
                raise ValueError("文件名与上传会话不一致")
            parts = [folder / str(index) for index in range(count)]
            if any(not part.is_file() for part in parts):
                raise ValueError("分块上传未完成")
            temporary = folder / "assembled.tmp"
            try:
                with temporary.open("wb") as merged:
                    for part in parts:
                        with part.open("rb") as source:
                            shutil.copyfileobj(source, merged)
                size = temporary.stat().st_size
                temporary.replace(target)
            finally:
                temporary.unlink(missing_ok=True)
            shutil.rmtree(folder)
        return filename, size
