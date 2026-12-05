"""Tests for the pure logic in build-redesign-images.py.

    python3 -B -m unittest discover -s scripts -p 'test_*.py'
"""

import importlib.util
import sys
import unittest
from pathlib import Path

import numpy as np

sys.dont_write_bytecode = True  # keep scripts/ free of __pycache__

_spec = importlib.util.spec_from_file_location(
    "build_redesign_images", Path(__file__).with_name("build-redesign-images.py")
)
b = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(b)

NOISE = 6 / 255


class CropBox(unittest.TestCase):
    def test_landscape_keeps_full_height(self):
        self.assertEqual(b.crop_box(1408, 768, 3 / 4, (0.5, 0.5)), (416, 0, 992, 768))

    def test_centred_on_focus(self):
        l, t, r, bottom = b.crop_box(1408, 768, 3 / 4, (0.618, 0.5))
        self.assertEqual((r - l, bottom - t), (576, 768))
        self.assertAlmostEqual((l + r) / 2, 0.618 * 1408, delta=1)

    def test_clamped_at_the_edges(self):
        self.assertEqual(b.crop_box(1408, 768, 3 / 4, (0.0, 0.5))[0], 0)
        self.assertEqual(b.crop_box(1408, 768, 3 / 4, (1.0, 0.5))[2], 1408)

    def test_tall_source_keeps_full_width(self):
        # A future portrait source, taller than 3:4: full width, cropped in height.
        self.assertEqual(b.crop_box(1500, 2400, 3 / 4, (0.5, 0.5)), (0, 200, 1500, 2200))
        self.assertEqual(b.crop_box(1500, 2400, 3 / 4, (0.5, 0.45)), (0, 80, 1500, 2080))
        self.assertEqual(b.crop_box(1500, 2400, 3 / 4, (0.5, 0.0)), (0, 0, 1500, 2000))

    def test_exact_aspect_is_untouched(self):
        self.assertEqual(b.crop_box(1290, 1720, 3 / 4, (0.2, 0.9)), (0, 0, 1290, 1720))


class FitWidth(unittest.TestCase):
    def test_never_enlarges(self):
        self.assertEqual(b.fit_width(576, 768, 1290), (576, 768))

    def test_shrinks_wider_images(self):
        self.assertEqual(b.fit_width(2580, 3440, 1290), (1290, 1720))


class WhitePoint(unittest.TestCase):
    def test_median_of_the_border(self):
        rgb = np.full((40, 40, 3), 0.98)
        rgb[10:30, 10:30] = 0.2  # art in the middle is ignored
        np.testing.assert_allclose(b.white_point(rgb), [0.98, 0.98, 0.98])


class LabelRegions(unittest.TestCase):
    def test_regions_sizes_and_border(self):
        mask = np.ones((9, 9), bool)
        mask[2:7, 2] = mask[2:7, 6] = mask[2, 2:7] = mask[6, 2:7] = False  # a ring
        labels, info = b.label_regions(mask)
        outside, inside = labels[0, 0], labels[4, 4]
        self.assertNotEqual(outside, inside)
        self.assertEqual(info[inside], (9, False))
        self.assertTrue(info[outside][1])
        self.assertEqual(labels[2, 2], -1)

    def test_diagonal_gap_does_not_connect(self):
        mask = np.array([[1, 0], [0, 1]], bool)
        _, info = b.label_regions(mask)
        self.assertEqual(len(info), 2)


class Filters(unittest.TestCase):
    def test_dilate_grows_a_square(self):
        mask = np.zeros((7, 7), bool)
        mask[3, 3] = True
        out = b.dilate(mask, 1)
        self.assertEqual(out.sum(), 9)
        self.assertTrue(out[2:5, 2:5].all())
        self.assertTrue(b.dilate(mask, 0)[3, 3])

    def test_median_drops_a_lone_speck_keeps_an_edge(self):
        a = np.zeros((9, 9))
        a[4, 4] = 1.0          # speck
        a[:, 7:] = 1.0         # a solid edge
        m = b.median3(a)
        self.assertEqual(m[4, 4], 0.0)
        self.assertEqual(m[4, 6], 0.0)  # the paper beside the edge stays paper
        self.assertEqual(m[4, 8], 1.0)

    def test_box_blur_keeps_the_mean_and_flat_areas(self):
        a = np.zeros((11, 11))
        a[5, 5] = 1.0
        out = b.box_blur(a, 1)
        self.assertAlmostEqual(out.sum(), 1.0)
        self.assertLess(out[5, 5], 1.0)
        np.testing.assert_allclose(b.box_blur(np.full((5, 5), 0.3), 2), 0.3)
        self.assertIs(b.box_blur(a, 0), a)


def paper(size=40):
    return np.ones((size, size, 3))


class UnmixWhite(unittest.TestCase):
    def run_unmix(self, rgb, opaque=0.10, curve=1.0):
        return b.unmix_white(rgb, np.ones(3), NOISE, opaque, curve, 1)

    def test_paper_and_its_grain_become_transparent(self):
        rgb = paper()
        rgb[5, 5] = 0.985        # a grain speck, under the noise
        rgb[20, 20] = 0.93       # a lone darker speck: the median drops it
        out = self.run_unmix(rgb)
        self.assertEqual(out[..., 3].max(), 0.0)
        self.assertEqual(out[..., :3].max(), 0.0)

    def test_paint_is_opaque_with_its_colour(self):
        rgb = paper()
        rgb[10:30, 10:30] = [0.9, 0.5, 0.3]
        out = self.run_unmix(rgb)
        self.assertEqual(out[20, 20, 3], 1.0)
        np.testing.assert_allclose(out[20, 20, :3], [0.9, 0.5, 0.3])

    def test_pale_wash_keeps_its_hue_with_partial_alpha(self):
        # A pale wash: half way to opaque. Its colour is unmixed (no white rim):
        # on white it composites back to the original pixel.
        rgb = paper()
        wash = np.array([1.0, 0.97, 0.94])
        rgb[10:30, 10:30] = wash
        out = self.run_unmix(rgb)
        a = out[20, 20, 3]
        self.assertTrue(0 < a < 1)
        back = out[20, 20, :3] * a + (1 - a)
        np.testing.assert_allclose(back, wash, atol=1e-9)
        self.assertLess(out[20, 20, 2], wash[2])  # more saturated than the wash

    def test_curve_fades_pale_paint_sooner(self):
        rgb = paper()
        rgb[10:30, 10:30] = [1.0, 0.96, 0.95]
        linear = self.run_unmix(rgb)[20, 20, 3]
        curved = self.run_unmix(rgb, curve=1.8)[20, 20, 3]
        self.assertLess(curved, linear)

    def test_enclosed_white_stays_opaque_open_white_does_not(self):
        rgb = paper(30)
        rgb[5:25, 5] = rgb[5:25, 24] = rgb[5, 5:25] = rgb[24, 5:25] = 0.2  # a closed outline
        out = self.run_unmix(rgb)
        self.assertEqual(out[15, 15, 3], 1.0)               # inside: a white thing
        np.testing.assert_allclose(out[15, 15, :3], 1.0)
        self.assertEqual(out[1, 1, 3], 0.0)                  # outside: paper
        # The thin dark outline: alpha enough to show its grey exactly on white.
        a = out[15, 5, 3]
        self.assertGreaterEqual(a, 0.8)
        np.testing.assert_allclose(out[15, 5, :3] * a + (1 - a), 0.2, atol=1e-9)

    def test_no_light_rim_beside_a_line(self):
        rgb = paper(30)
        rgb[:, 15:17] = 0.3                                  # a line on open paper
        out = self.run_unmix(rgb)
        self.assertEqual(out[10, 13, 3], 0.0)                # paper two pixels away
        self.assertEqual(out[10, 14, 3], 0.0)                # and right beside it


class UnmixBlack(unittest.TestCase):
    def test_black_is_transparent_light_is_opaque(self):
        rgb = np.zeros((10, 10, 3))
        rgb[5, 5] = [1.0, 0.9, 0.7]
        out = b.unmix_black(rgb, NOISE)
        self.assertEqual(out[0, 0, 3], 0.0)
        self.assertEqual(out[5, 5, 3], 1.0)

    def test_glow_keeps_its_colour(self):
        rgb = np.zeros((4, 4, 3))
        rgb[1, 1] = [0.4, 0.2, 0.1]  # a dim orange glow on black
        out = b.unmix_black(rgb, 0.0)
        self.assertAlmostEqual(out[1, 1, 3], 0.4)
        np.testing.assert_allclose(out[1, 1, :3], [1.0, 0.5, 0.25])
        # Screened back onto black, it is the original pixel.
        np.testing.assert_allclose(out[1, 1, :3] * out[1, 1, 3], [0.4, 0.2, 0.1])

    def test_noise_is_removed(self):
        rgb = np.full((4, 4, 3), 5 / 255)
        self.assertEqual(b.unmix_black(rgb, NOISE)[..., 3].max(), 0.0)


class Boxes(unittest.TestCase):
    def test_alpha_bbox(self):
        a = np.zeros((10, 20))
        a[2:5, 3:9] = 0.5
        self.assertEqual(b.alpha_bbox(a, 0.1), (3, 2, 9, 5))
        self.assertIsNone(b.alpha_bbox(a, 0.6))

    def test_pad_box(self):
        self.assertEqual(b.pad_box((10, 10, 20, 30), 2), (8, 8, 22, 32))

    def test_pad_box_square(self):
        l, t, r, bottom = b.pad_box((10, 10, 20, 30), 0, square=True)
        self.assertEqual((r - l, bottom - t), (20, 20))
        self.assertEqual(((l + r) / 2, (t + bottom) / 2), (15, 20))

    def test_crop_past_the_edge_is_transparent(self):
        rgba = np.ones((4, 4, 4))
        out = b.crop_rgba(rgba, (-2, -1, 3, 4))
        self.assertEqual(out.shape, (5, 5, 4))
        self.assertEqual(out[0, 0, 3], 0.0)
        self.assertEqual(out[1, 2, 3], 1.0)


class Edges(unittest.TestCase):
    def test_fade_edges(self):
        rgba = np.ones((20, 20, 4))
        out = b.fade_edges(rgba, 5)
        self.assertLess(out[0, 10, 3], 0.05)
        self.assertLess(out[10, 19, 3], 0.05)
        self.assertEqual(out[10, 10, 3], 1.0)
        np.testing.assert_array_equal(out[..., :3], 1.0)  # colour untouched
        self.assertIs(b.fade_edges(rgba, 0), rgba)

    def test_resize_does_not_bleed_transparent_colour(self):
        # Opaque white beside transparent pure red: no pink fringe after resizing.
        rgba = np.zeros((8, 8, 4))
        rgba[..., 0] = 1.0                 # red everywhere, hidden
        rgba[:, :4] = [1.0, 1.0, 1.0, 1.0]  # left half opaque white
        out = b.resize_rgba(rgba, (16, 16))
        visible = out[..., 3] > 0.01
        np.testing.assert_allclose(out[visible][:, 1], 1.0, atol=1e-5)
        np.testing.assert_allclose(out[visible][:, 2], 1.0, atol=1e-5)

    def test_resize_same_size_is_untouched(self):
        rgba = np.random.default_rng(1).random((5, 6, 4))
        self.assertIs(b.resize_rgba(rgba, (6, 5)), rgba)

    def test_to_8bit_clears_hidden_colour(self):
        rgba = np.array([[[0.5, 0.5, 0.5, 0.0], [1.0, 0.5, 0.0, 1.0]]])
        out = b.to_8bit(rgba)
        self.assertEqual(out.dtype, np.uint8)
        self.assertEqual(out[0, 0].tolist(), [0, 0, 0, 0])
        self.assertEqual(out[0, 1].tolist(), [255, 128, 0, 255])


if __name__ == "__main__":
    unittest.main()
