from concurrent.futures import ThreadPoolExecutor
from dataclasses import asdict
import json
import logging
from pathlib import Path
from threading import Lock
from uuid import uuid4

from ..pipeline import ClipOptions, Progress, create_highlight

TERMINAL = {"completed", "failed"}
logger = logging.getLogger(__name__)


class Jobs:
    def __init__(self, data: Path, model: Path, device: str | None, publish):
        self.folder = data / "jobs"
        self.outputs = data / "outputs"
        self.folder.mkdir(parents=True, exist_ok=True)
        self.outputs.mkdir(parents=True, exist_ok=True)
        self.model = model
        self.device = device
        self.publish = publish
        self.lock = Lock()
        self.executor = ThreadPoolExecutor(max_workers=1, thread_name_prefix="hoopcut")
        self.active_uploads = {}
        for path in self.folder.glob("*.json"):
            job = self.read(path.stem)
            if job and not job["completed"]:
                job.update(status="failed", stage="任务中断", completed=True, error="工作台已重启，请重新发起任务")
                self._save(path.stem, job)

    def read(self, task_id: str) -> dict | None:
        path = self.folder / f"{task_id}.json"
        if path.is_file():
            return json.loads(path.read_text(encoding="utf-8"))
        return None

    def _save(self, task_id: str, job: dict) -> None:
        destination = self.folder / f"{task_id}.json"
        temporary = destination.with_suffix(".tmp")
        temporary.write_text(json.dumps(job, ensure_ascii=False), encoding="utf-8")
        temporary.replace(destination)

    def start(self, file_id: str, source: Path, options: ClipOptions) -> str:
        with self.lock:
            if file_id in self.active_uploads:
                return self.active_uploads[file_id]
            if not source.is_file():
                raise FileNotFoundError("找不到已上传的视频")
            task_id = str(uuid4())
            job = {
                "status": "starting", "progress": 0, "stage": "已加入处理队列",
                "completed": False, "filename": source.name.removeprefix(f"{file_id}_"),
                "settings": asdict(options),
            }
            self._save(task_id, job)
            self.active_uploads[file_id] = task_id
            self.executor.submit(self._run, task_id, file_id, source, options, job)
            return task_id

    def _run(self, task_id: str, file_id: str, source: Path, options: ClipOptions, job: dict) -> None:
        def update(status: str, progress: int, stage: str, **fields) -> None:
            job.update(status=status, progress=progress, stage=stage, completed=status in TERMINAL, **fields)
            self._save(task_id, job)
            try:
                self.publish(task_id, {**job, "log": stage})
            except Exception:
                logger.exception("Unable to publish job progress")

        def on_progress(event: Progress) -> None:
            update(
                event.status, event.percent, event.message,
                current=event.current, total=event.total,
            )

        try:
            output = self.outputs / f"{task_id}_highlight.mp4"
            reel = create_highlight(source, output, options, self.model, self.device, on_progress=on_progress)
            result = {
                "totalShots": reel.attempts, "madeShots": reel.makes, "accuracy": reel.accuracy,
                "highlightVideo": reel.output.name if reel.output else None,
                "timestamps": [{"frame": s.shot_frame, "timestamp": s.shot_time, "made": True} for s in reel.segments],
                "segments": [asdict(segment) for segment in reel.segments],
                "fileSize": output.stat().st_size if reel.output else 0,
            }
            with self.lock:
                source.unlink(missing_ok=True)
                update("completed", 100, "集锦已生成" if reel.output else "检测完成", result=result)
        except Exception as error:
            logger.exception("Job %s failed", task_id)
            update("failed", job["progress"], "处理失败", error=str(error))
        finally:
            with self.lock:
                self.active_uploads.pop(file_id, None)
