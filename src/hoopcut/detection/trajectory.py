"""Spatial heuristics for a ball trajectory crossing the rim."""

from math import hypot

Point = tuple[int, int]
Observation = tuple[Point, int, int, int]


def clean_ball_pos(positions: list[Observation], frame: int) -> None:
    if len(positions) >= 2:
        (x1, y1), previous, width1, height1 = positions[-2]
        (x2, y2), current, width2, height2 = positions[-1]
        jumped = current - previous < 5 and hypot(x2 - x1, y2 - y1) > 4 * hypot(width1, height1)
        stretched = width2 * 1.4 < height2 or height2 * 1.4 < width2
        if jumped or stretched:
            positions.pop()
    while positions and frame - positions[0][1] > 30:
        positions.pop(0)


def clean_hoop_pos(positions: list[Observation]) -> None:
    if len(positions) >= 2:
        (x1, y1), previous, width1, height1 = positions[-2]
        (x2, y2), current, width2, height2 = positions[-1]
        jumped = current - previous < 5 and hypot(x2 - x1, y2 - y1) > 0.5 * hypot(width1, height1)
        stretched = width2 * 1.3 < height2 or height2 * 1.3 < width2
        if jumped or stretched:
            positions.pop()
    del positions[:-25]


def in_hoop_region(center: Point, hoop: Observation) -> bool:
    x, y = center
    (cx, cy), _, width, height = hoop
    return abs(x - cx) < width and cy - height < y < cy + 0.5 * height


def above_rim(center: Point, hoop: Observation) -> bool:
    x, y = center
    (cx, cy), _, width, height = hoop
    return abs(x - cx) < 4 * width and cy - 2 * height < y < cy - 0.5 * height


def below_rim(center: Point, hoop: Observation) -> bool:
    return center[1] > hoop[0][1] + 0.5 * hoop[3]


def crosses_rim(positions: list[Observation], hoop: Observation) -> bool:
    (cx, cy), _, width, height = hoop
    rim_y = cy - 0.5 * height
    for above, below in reversed(list(zip(positions, positions[1:]))):
        (x1, y1), (x2, y2) = above[0], below[0]
        if y1 < rim_y <= y2:
            crossing_x = x1 + (x2 - x1) * (rim_y - y1) / (y2 - y1)
            return abs(crossing_x - cx) < 0.4 * width + 10
    return False
