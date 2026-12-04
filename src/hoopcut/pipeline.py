"""Compose detection and video export without a server or UI dependency."""

from collections.abc import Callable
from dataclasses import dataclass
from pathlib import Path
from tempfile import TemporaryDirectory

from .editing import Segment, export_reel, ffmpeg_path

DEFAULT_MODEL = Path(__file__).parent / "models" / "best.pt"
VIDEO_EXTENSIONS = ("mp4", "mov", "mkv", "avi", "webm", "wmv", "flv")
Reporter = Callable[[str, int, str], None]


@dataclass(frozen=True)
class Progress:
    status: str
    percent: int
    message: str
    current: int | None = None
    total: int | None = None


@dataclass(frozen=True)
class ClipOptions:
    before: float = 3
    after: float = 1
    annotate: bool = True

    def __post_init__(self) -> None:
        for value, maximum, label in ((self.before, 30, "进球前"), (self.after, 10, "进球后")):
            if type(value) not in (int, float) or not 1 <= value <= maximum:
                raise ValueError(f"{label}保留时间须为 1–{maximum} 秒")
        if type(self.annotate) is not bool:
            raise ValueError("轨迹标注参数须为布尔值")


@dataclass(frozen=True)
class Reel:
    attempts: int
    makes: int
    accuracy: float
    segments: list[Segment]
    output: Path | None


def create_highlight(
    source: Path,
    output: Path,
    options: ClipOptions = ClipOptions(),
    model_path: Path = DEFAULT_MODEL,
    device: str | None = None,
    report: Reporter | None = None,
    *,
    on_progress: Callable[[Progress], None] | None = None,
) -> Reel:
    source, output, model_path = (Path(path).resolve() for path in (source, output, model_path))
    if source == output or output.suffix.lower() != ".mp4":
        raise ValueError("请选择与输入不同的 MP4 输出路径")
    if not source.is_file():
        raise ValueError(f"找不到输入文件：{source}")
    if not model_path.is_file():
        raise ValueError(f"找不到模型权重：{model_path}")
    ffmpeg_path()

    def notify(
        status: str, progress: int, text: str, current: int | None = None, total: int | None = None
    ) -> None:
        if report is not None:
            report(status, progress, text)
        if on_progress is not None:
            on_progress(Progress(status, progress, text, current, total))

    notify("detecting", 5, "正在加载 YOLOv8 模型")
    from .detection.video import BasketballShotDetector

    detector = BasketballShotDetector(model_path, device)
    with TemporaryDirectory(prefix="hoopcut-") as folder:
        annotated = Path(folder) / "annotated.mp4" if options.annotate else None

        def on_frame(current: int, total: int) -> None:
            progress = 8 + int(62 * min(current / total, 1)) if total > 0 else 8
            label = f"已分析 {current:,} / {total:,} 帧" if total > 0 else f"已分析 {current:,} 帧"
            notify("detecting", progress, label, current, total if total > 0 else None)

        detection = detector.analyze(source, annotated, on_frame=on_frame)
        segments = []
        reel_start = 0.0
        for shot in detection.shots:
            if not shot.made:
                continue
            start = max(0.0, shot.timestamp - options.before)
            end = min(detection.duration, shot.timestamp + options.after)
            if end <= start:
                continue
            segments.append(Segment(start, end, reel_start, shot.frame, shot.timestamp))
            reel_start += end - start

        attempts = len(detection.shots)
        makes = sum(shot.made for shot in detection.shots)
        accuracy = round(makes * 100 / attempts, 2) if attempts else 0.0
        if not segments:
            return Reel(attempts, makes, accuracy, [], None)

        notify("generating", 75, f"正在生成 {len(segments)} 段进球片段")

        def on_segment(current: int, total: int) -> None:
            notify("generating", 75 + int(22 * current / total), f"已导出 {current} / {total} 段", current, total)

        export_reel(source, detection.annotated, segments, output, on_segment)
    return Reel(attempts, makes, accuracy, segments, output)
