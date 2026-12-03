from collections.abc import Callable
from dataclasses import dataclass
from math import ceil, isfinite
from pathlib import Path

import cv2
import torch
from ultralytics import YOLO

from .trajectory import (
    Observation,
    above_rim,
    below_rim,
    clean_ball_pos,
    clean_hoop_pos,
    crosses_rim,
    in_hoop_region,
)


@dataclass(frozen=True)
class Shot:
    frame: int
    timestamp: float
    made: bool


@dataclass(frozen=True)
class Detection:
    shots: list[Shot]
    duration: float
    annotated: Path | None


def preferred_device() -> str:
    if torch.cuda.is_available():
        return "cuda"
    if torch.backends.mps.is_available():
        return "mps"
    return "cpu"


class BasketballShotDetector:
    def __init__(self, model_path: Path, device: str | None = None):
        self.model = YOLO(str(model_path))
        self.device = device or preferred_device()

    def analyze(
        self,
        video: Path,
        annotated: Path | None = None,
        on_frame: Callable[[int, int], None] | None = None,
        on_shot: Callable[[Shot], None] | None = None,
    ) -> Detection:
        capture = cv2.VideoCapture(str(video))
        writer = None
        shots: list[Shot] = []
        balls: list[Observation] = []
        hoops: list[Observation] = []
        up_frame = down_frame = None
        frame_count = 0
        try:
            fps = capture.get(cv2.CAP_PROP_FPS)
            if not capture.isOpened() or not isfinite(fps) or fps <= 0:
                raise ValueError("无法读取视频或获取帧率，请检查文件是否可正常播放")
            frame_total = int(capture.get(cv2.CAP_PROP_FRAME_COUNT))
            if annotated is not None:
                size = (int(capture.get(cv2.CAP_PROP_FRAME_WIDTH)), int(capture.get(cv2.CAP_PROP_FRAME_HEIGHT)))
                writer = cv2.VideoWriter(str(annotated), cv2.VideoWriter_fourcc(*"mp4v"), fps, size)
                if not writer.isOpened():
                    raise RuntimeError("无法写入轨迹标注视频，可关闭轨迹标注后重试")

            while True:
                readable, frame = capture.read()
                if not readable:
                    break

                predictions = self.model(frame, conf=0.15, device=self.device, verbose=False)
                ball_boxes = []
                for result in predictions:
                    for x1, y1, x2, y2, confidence, label in result.boxes.data.cpu().tolist():
                        x1, y1, x2, y2 = map(int, (x1, y1, x2, y2))
                        width, height = x2 - x1, y2 - y1
                        center = ((x1 + x2) // 2, (y1 + y2) // 2)
                        observation = (center, frame_count, width, height)
                        confidence = ceil(confidence * 100) / 100
                        if label == 1 and confidence > 0.3:
                            hoops.append(observation)
                        if label == 0 and (confidence > 0.25 or (hoops and in_hoop_region(center, hoops[-1]))):
                            balls.append(observation)
                            ball_boxes.append((x1, y1, x2, y2))

                clean_ball_pos(balls, frame_count)
                clean_hoop_pos(hoops)
                if up_frame is not None and frame_count - up_frame > 30 and down_frame is None:
                    up_frame = None
                if balls and hoops:
                    center, observed_frame, _, _ = balls[-1]
                    if up_frame is None and above_rim(center, hoops[-1]):
                        up_frame = observed_frame
                    if up_frame is not None and down_frame is None and observed_frame > up_frame:
                        if below_rim(center, hoops[-1]):
                            down_frame = observed_frame
                    if down_frame is not None and frame_count % 10 == 0:
                        trajectory = [point for point in balls if up_frame <= point[1] <= down_frame]
                        shot = Shot(down_frame, round(down_frame / fps, 2), crosses_rim(trajectory, hoops[-1]))
                        shots.append(shot)
                        if on_shot:
                            on_shot(shot)
                        up_frame = down_frame = None

                if writer is not None:
                    for point in balls:
                        cv2.circle(frame, point[0], 3, (255, 0, 0), -1)
                    for x1, y1, x2, y2 in ball_boxes:
                        cv2.rectangle(frame, (x1, y1), (x2, y2), (0, 0, 255), 2)
                    writer.write(frame)

                frame_count += 1
                if on_frame and (frame_count == 1 or frame_count % 30 == 0):
                    on_frame(frame_count, frame_total)

            if frame_count == 0:
                raise ValueError("视频中没有可解码的画面")
            if down_frame is not None and hoops:
                trajectory = [point for point in balls if up_frame <= point[1] <= down_frame]
                shot = Shot(down_frame, round(down_frame / fps, 2), crosses_rim(trajectory, hoops[-1]))
                shots.append(shot)
                if on_shot:
                    on_shot(shot)
            return Detection(shots, frame_count / fps, annotated)
        finally:
            capture.release()
            if writer is not None:
                writer.release()
