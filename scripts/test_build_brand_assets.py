"""Tests for the pure logic in build-brand-assets.py.

    python3 -B -m unittest discover -s scripts -p 'test_*.py'
"""

import importlib.util
import sys
import tempfile
import unittest
from pathlib import Path

import numpy as np
from PIL import Image

sys.dont_write_bytecode = True  # keep scripts/ free of __pycache__

_spec = importlib.util.spec_from_file_location(
    "build_brand_assets", Path(__file__).with_name("build-brand-assets.py")
)
b = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(b)

PINK = np.array([1.0, 0.6, 0.8])


def disc_on_black(size=40, r=10, edge=None):
    """A solid pink disc on black. `edge` = {(y, x): share} puts anti-aliased pixels."""
    rgb = np.zeros((size, size, 3))
    yy, xx = np.mgrid[:size, :size]
    rgb[(yy - size / 2) ** 2 + (xx - size / 2) ** 2 <= r * r] = PINK
    for (y, x), share in (edge or {}).items():
        rgb[y, x] = PINK * share
    return rgb


class UnmixBlack(unittest.TestCase):
    def test_black_becomes_transparent(self):
        out = b.unmix_black(disc_on_black(), radius=3)
        self.assertEqual(out[0, 0, 3], 0.0)
        self.assertTrue((out[0, 0, :3] == 0).all())

    def test_solid_colour_stays_opaque_and_unchanged(self):
        out = b.unmix_black(disc_on_black(), radius=3)
        np.testing.assert_allclose(out[20, 20], [*PINK, 1.0])

    def test_edge_pixel_gets_solid_colour_and_partial_alpha(self):
        # Just outside the disc's right edge, 40% of the pink.
        out = b.unmix_black(disc_on_black(edge={(20, 31): 0.4}), radius=3)
        np.testing.assert_allclose(out[20, 31, :3], PINK, atol=1e-9)
        self.assertAlmostEqual(out[20, 31, 3], 0.4, places=6)

    def test_edge_pixel_over_black_matches_the_source(self):
        # The point of unmixing: composited back on black, nothing changes.
        src = disc_on_black(edge={(20, 31): 0.4, (9, 20): 0.75})
        out = b.unmix_black(src, radius=3)
        np.testing.assert_allclose(out[..., :3] * out[..., 3:4], src, atol=1e-9)

    def test_faint_noise_becomes_transparent(self):
        src = disc_on_black()
        src[2, 2] = [10 / 255, 12 / 255, 9 / 255]
        out = b.unmix_black(src, radius=3)
        self.assertEqual(out[2, 2, 3], 0.0)

    def test_dim_edge_pixel_is_never_opaque_dark(self):
        # A dim pixel whose only same-hue neighbour is more noise must not
        # become an opaque dark speck.
        src = disc_on_black()
        src[20, 31] = [0.10, 0.06, 0.02]
        src[20, 32] = [0.12, 0.072, 0.024]
        out = b.unmix_black(src, radius=3)
        visible = out[20, 31, :3] * out[20, 31, 3]
        np.testing.assert_allclose(visible, src[20, 31], atol=1e-9)
        self.assertLess(out[20, 31, 3], 0.5)


class Shapes(unittest.TestCase):
    def test_labels_separate_shapes_and_joins_diagonals(self):
        mask = np.zeros((6, 6), bool)
        mask[0, 0] = mask[1, 1] = True   # diagonal: one shape
        mask[4:6, 4:6] = True            # another
        labels, sizes = b.label_shapes(mask)
        self.assertEqual(sorted(sizes[1:]), [2, 4])
        self.assertEqual(labels[0, 0], labels[1, 1])
        self.assertNotEqual(labels[0, 0], labels[5, 5])

    def test_mark_keeps_big_shapes_and_drops_letters(self):
        # Like the logo: two big leaves, many small letters.
        sizes = [0, 88000, 30000, 3400, 1700, 300]
        self.assertEqual(b.mark_labels(sizes), [1, 2])


class Geometry(unittest.TestCase):
    def test_bbox_is_end_exclusive(self):
        a = np.zeros((10, 10))
        a[2:5, 3:8] = 1
        self.assertEqual(b.bbox(a), (3, 2, 8, 5))

    def test_max_radius_uses_pixel_corners(self):
        a = np.zeros((4, 4))
        a[0, 0] = 1
        self.assertAlmostEqual(b.max_radius(a, 2, 2), np.hypot(2, 2))

    def test_circle_fit_puts_furthest_pixel_on_the_safe_circle(self):
        scale = b.circle_fit_scale(radius_px=300, canvas=1024, share=66 / 108)
        self.assertAlmostEqual(300 * scale, 1024 * 66 / 108 / 2)
        smaller = b.circle_fit_scale(300, 1024, 66 / 108, margin_px=3)
        self.assertAlmostEqual(300 * smaller, 1024 * 66 / 108 / 2 - 3)

    def test_android_splash_width_keeps_image_inside_192dp_circle(self):
        # Square image whose furthest pixel is at the corner: 192dp circle
        # needs imageWidth * sqrt(2) <= 192.
        w = b.android_splash_max_width(100, 100, radius_px=np.hypot(50, 50))
        self.assertEqual(w, 135)
        # A taller image is fitted by its height.
        self.assertEqual(b.android_splash_max_width(400, 500, radius_px=250), 192)


class PngChecks(unittest.TestCase):
    def test_rgb_png_has_no_alpha_and_rgba_does(self):
        with tempfile.TemporaryDirectory() as d:
            rgb, rgba = Path(d, "rgb.png"), Path(d, "rgba.png")
            Image.new("RGB", (4, 4)).save(rgb)
            Image.new("RGBA", (4, 4)).save(rgba)
            self.assertEqual(b.png_colour_type(rgb), (2, False))
            self.assertEqual(b.png_colour_type(rgba)[0], 6)


class Resize(unittest.TestCase):
    def test_no_dark_halo_when_scaling_an_edge(self):
        # Pink square on transparent: after scaling, no pixel gets darker than pink.
        rgba = np.zeros((20, 20, 4))
        rgba[5:15, 5:15] = [*PINK, 1]
        out = b.resize(rgba, 33, 33)
        visible = out[..., 3] > 0.01
        np.testing.assert_allclose(out[visible][:, :3], np.tile(PINK, (visible.sum(), 1)), atol=0.02)



class NotificationIcon(unittest.TestCase):
    def mark(self):
        m = np.zeros((40, 30, 4))
        m[..., :3] = [1.0, 0.2, 0.6]  # pink
        m[5:35, 3:27, 3] = 1.0
        m[0:5, 10:20, 3] = 0.5  # soft edge
        return m

    def test_silhouette_is_white_and_keeps_alpha(self):
        out = b.silhouette(self.mark())
        visible = out[..., 3] > 0
        self.assertTrue(np.all(out[visible][:, :3] == 1.0))
        self.assertTrue(np.all(out[~visible][:, :3] == 0.0))
        np.testing.assert_array_equal(out[..., 3], self.mark()[..., 3])

    def test_notification_icon_is_96px_white_inside_the_content_area(self):
        icon = b.notification_icon(self.mark())
        self.assertEqual(icon.shape, (96, 96, 4))
        visible = icon[..., 3] > 0
        self.assertTrue(np.all(icon[visible][:, :3] == 1.0))
        x0, y0, x1, y1 = b.bbox(icon[..., 3])
        self.assertLessEqual(max(x1 - x0, y1 - y0), round(96 * 20 / 24) + 1)
        self.assertGreaterEqual(min(x0, y0), (96 - 81) // 2 - 1)

class Background(unittest.TestCase):
    def test_hex_rgb(self):
        np.testing.assert_allclose(b.hex_rgb("#1C0A16"), np.array([28, 10, 22]) / 255)

    def test_background_is_the_app_berry(self):
        self.assertEqual(b.BACKGROUND, "#1C0A16")

    def test_on_background_mixes_by_alpha(self):
        rgba = np.zeros((1, 3, 4))
        rgba[0, 1] = [*PINK, 1.0]
        rgba[0, 2] = [*PINK, 0.5]
        out = b.on_background(rgba, "#1C0A16")
        berry = b.hex_rgb("#1C0A16")
        np.testing.assert_allclose(out[0, 0], berry)
        np.testing.assert_allclose(out[0, 1], PINK)
        np.testing.assert_allclose(out[0, 2], (PINK + berry) / 2)


class FeatureGraphic(unittest.TestCase):
    def test_layout_centres_logo_and_line_as_one_block(self):
        lx, ly, text_y = b.feature_layout(600, 270, 50, size=(1024, 500), gap=30)
        self.assertEqual(lx, 212)
        self.assertEqual(ly, 75)  # (500 - (270 + 30 + 50)) // 2
        self.assertEqual(text_y, 75 + 270 + 30 + 25)

    @unittest.skipUnless(b.FEATURE_FONT.exists(), "Poppins isn't in node_modules")
    def test_feature_graphic_is_1024x500_rgb_on_berry(self):
        logo = np.zeros((60, 140, 4))
        logo[10:50, 20:120] = [*PINK, 1.0]
        img = b.feature_graphic(logo)
        self.assertEqual((img.size, img.mode), ((1024, 500), "RGB"))
        self.assertEqual(img.getpixel((0, 0)), (28, 10, 22))
        self.assertEqual(img.getpixel((1023, 499)), (28, 10, 22))


if __name__ == "__main__":
    unittest.main()
