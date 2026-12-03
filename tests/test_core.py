import math
import unittest

from hoopcut.detection.trajectory import Observation, clean_hoop_pos, crosses_rim
from hoopcut.pipeline import ClipOptions


class TrajectoryTest(unittest.TestCase):
    def setUp(self):
        self.hoop: Observation = ((100, 100), 10, 20, 20)

    def test_vertical_shot_crosses_rim(self):
        positions = [((100, 80), 10, 8, 8), ((100, 110), 11, 8, 8)]
        self.assertTrue(crosses_rim(positions, self.hoop))

    def test_distance_and_direction_matter(self):
        outside = [((135, 80), 10, 8, 8), ((135, 110), 11, 8, 8)]
        rising = [((100, 110), 10, 8, 8), ((100, 80), 11, 8, 8)]
        self.assertFalse(crosses_rim(outside, self.hoop))
        self.assertFalse(crosses_rim(rising, self.hoop))

    def test_bad_hoop_box_is_discarded_once(self):
        positions = [self.hoop, ((200, 200), 11, 30, 5)]
        clean_hoop_pos(positions)
        self.assertEqual(positions, [self.hoop])


class ClipOptionsTest(unittest.TestCase):
    def test_limits(self):
        self.assertEqual(ClipOptions(30, 10, False).before, 30)
        for before, after in [(0, 1), (31, 1), (1, 11), (1, math.nan), (True, 1)]:
            with self.subTest(before=before, after=after), self.assertRaises(ValueError):
                ClipOptions(before, after)
