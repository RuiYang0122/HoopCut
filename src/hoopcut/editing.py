"""Frame-accurate cuts, browser-compatible encoding, and assembly."""

import shutil
import subprocess
import tempfile
from collections.abc import Callable
from dataclasses import dataclass
from pathlib import Path



@dataclass(frozen=True)
class Segment:
    source_start: float
    source_end: float
    reel_start: float
    shot_frame: int
    shot_time: float


def ffmpeg_path() -> str:
    executable = shutil.which("ffmpeg")
    if executable is None:
        raise RuntimeError("找不到 FFmpeg，请安装后将 ffmpeg 加入 PATH")
    return executable


def encode(command: list[str], cwd: Path) -> None:
    result = subprocess.run(
        [ffmpeg_path(), "-nostdin", "-hide_banner", "-loglevel", "error", "-y", *command],
        cwd=cwd,
        capture_output=True,
        text=True,
        errors="replace",
    )
    if result.returncode != 0:
        detail = result.stderr.strip().splitlines()
        raise RuntimeError("FFmpeg 导出失败" + (f"（{detail[-1]}）" if detail else ""))


def export_reel(
    source: Path,
    annotated: Path | None,
    segments: list[Segment],
    output: Path,
    on_segment: Callable[[int, int], None],
) -> None:
    output.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(prefix=".hoopcut-", dir=output.parent) as folder:
        work = Path(folder)
        filenames = []
        for index, segment in enumerate(segments, start=1):
            name = f"clip-{index:04d}.mp4"
            seek = ["-ss", f"{segment.source_start:.6f}"]
            inputs = [*seek, "-i", str(annotated or source)]
            audio = "0:a:0?"
            if annotated is not None:
                inputs += [*seek, "-i", str(source)]
                audio = "1:a:0?"
            encode(
                [
                    *inputs, "-t", f"{segment.source_end - segment.source_start:.6f}",
                    "-map", "0:v:0", "-map", audio, "-sn",
                    "-vf", "pad=ceil(iw/2)*2:ceil(ih/2)*2",
                    "-c:v", "libx264", "-preset", "fast", "-crf", "20", "-pix_fmt", "yuv420p",
                    "-c:a", "aac", "-movflags", "+faststart", name,
                ],
                work,
            )
            filenames.append(name)
            on_segment(index, len(segments))

        reel = work / "reel.mp4"
        if len(filenames) == 1:
            (work / filenames[0]).replace(reel)
        else:
            (work / "concat.txt").write_text(
                "".join(f"file '{name}'\n" for name in filenames), encoding="utf-8"
            )
            encode(
                ["-f", "concat", "-safe", "1", "-i", "concat.txt", "-c", "copy",
                 "-movflags", "+faststart", reel.name],
                work,
            )
        reel.replace(output)
