import argparse
import json
import logging
import os
import sys
from dataclasses import asdict
from pathlib import Path

from .pipeline import DEFAULT_MODEL, ClipOptions, create_highlight


def main() -> int:
    parser = argparse.ArgumentParser(prog="hoopcut", description="AI 篮球视频自动剪辑系统")
    commands = parser.add_subparsers(dest="command", required=True)
    clip = commands.add_parser("clip", help="检测进球并导出 MP4 集锦")
    clip.add_argument("source", type=Path, help="比赛或训练录像")
    clip.add_argument("-o", "--output", type=Path, help="输出路径，默认在输入旁生成 *_highlights.mp4")
    clip.add_argument("--before", type=float, default=3, help="进球前保留秒数，默认 3")
    clip.add_argument("--after", type=float, default=1, help="进球后保留秒数，默认 1")
    clip.add_argument("--clean", action="store_true", help="保留原画面，关闭轨迹标注")
    clip.add_argument("--model", type=Path, default=DEFAULT_MODEL, help="替换 YOLOv8 权重")
    clip.add_argument("--device", help="推理设备，默认自动选择")
    studio = commands.add_parser("studio", help="启动本地工作台的处理服务")
    studio.add_argument("--port", type=int, default=5000)
    studio.add_argument("--data-dir", type=Path, default=Path(os.getenv("HOOPCUT_DATA_DIR", ".hoopcut")))
    studio.add_argument("--model", type=Path, default=DEFAULT_MODEL)
    studio.add_argument("--device")

    args = parser.parse_args()
    try:
        if args.command == "studio":
            from .studio import run

            logging.basicConfig(level=logging.INFO)
            run(args.port, args.data_dir, args.model, args.device)
        else:
            output = args.output or args.source.with_name(f"{args.source.stem}_highlights.mp4")
            reel = create_highlight(
                args.source,
                output,
                ClipOptions(args.before, args.after, not args.clean),
                model_path=args.model,
                device=args.device,
                report=lambda _status, percent, message: print(f"{percent:>3}%  {message}", file=sys.stderr),
            )
            print(json.dumps(asdict(reel), ensure_ascii=False, indent=2, default=str))
    except (OSError, ValueError, RuntimeError) as error:
        print(f"HoopCut：{error}", file=sys.stderr)
        return 1
    return 0
