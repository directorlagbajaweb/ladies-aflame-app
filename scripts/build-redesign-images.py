#!/usr/bin/env python3
"""Build the redesign's images from assets/images/redesign/source/.

    python3 scripts/build-redesign-images.py

Re-run it after replacing a file in source/; every output below is
regenerated. The sources are only read, never written.

Needs Pillow and numpy for Python 3 (not npm packages; nothing is added to
package.json). Install with `python3 -m pip install pillow numpy` if missing.

Outputs (assets/images/redesign/, the names src/content/imageSlots.ts expects):
  onboarding-1.jpg   3:4 crop around the woman at the window
  onboarding-2.jpg   3:4 crop around the hands, journal and pen
  onboarding-3.jpg   3:4 crop around the woman and the glowing Bible
                     Photos are cropped, never enlarged, and only shrunk if
                     wider than MAX_WIDTH.
  stories-hero.png   the watercolour storybook; its white paper made
                     transparent, empty margins trimmed, at most MAX_WIDTH wide
  flame-intro.png    the flame; its black made transparent, cropped square
                     around the flame and its glow, FLAME_SIZE x FLAME_SIZE

Transparency without halos: a soft edge is a mix of the art and the
background, so it gets the art's colour back with a matching alpha
("unmixing"). On white paper, watercolour darkens the white (multiply): the
pixel is 1 - alpha x (1 - colour). On black, light adds to the black
(screen): the pixel is alpha x colour.
"""

from __future__ import annotations

import sys
from collections import deque
from pathlib import Path

try:
    import numpy as np
    from PIL import Image, ImageFilter
except ImportError as e:  # pragma: no cover
    sys.exit(f"Missing {e.name}. Install it with: python3 -m pip install pillow numpy")

ROOT = Path(__file__).resolve().parent.parent
SOURCE = ROOT / "assets/images/redesign/source"
OUT = ROOT / "assets/images/redesign"

# The phone is at most 430pt wide, at 3x.
MAX_WIDTH = 1290
PHOTO_ASPECT = 3 / 4             # width / height of the onboarding slides
JPEG_QUALITY = 85

# Where each photo's subject is, as shares of the source's width and height.
# The crop is centred on this point (as far as the edges allow). Retune them
# when a source is replaced.
PHOTOS = {
    # Her face, hands and the Bible with the cross (she sits right of centre).
    "onboarding-1": (0.618, 0.5),
    # The hands, journal and pen. The candle, far left, does not fit beside
    # them in 3:4. They sit in the top half, above the slide's fade.
    "onboarding-2": (0.447, 0.5),
    # Her face and the glowing Bible.
    "onboarding-3": (0.579, 0.5),
}

# Storybook on white paper.
# Paper darker than this (distance from white) still counts as paper: the
# scan's grain and faint vignette.
PAPER_NOISE = 6 / 255
# Paint at least this far from white is opaque. Paler paint fades out with
# its colour kept (unmixed), so washes stay soft on any background.
PAINT_OPAQUE = 0.10
# How the paler paint fades: above 1 it fades sooner, which keeps the pale
# outer wash from showing as a light bloom on the dark screens.
FADE_CURVE = 1.8
# Blur radius (px) used only to decide which white areas paint encloses, so
# a tiny gap in a faint pencil line doesn't let the paper in.
GRAIN_RADIUS = 1
# Trim: margins fainter than this alpha are empty. Then this much padding (a
# share of the longer side), over which the edge fades to nothing.
TRIM_ALPHA = 2 / 255
STORY_PADDING = 0.02

# Flame on black.
BLACK_NOISE = 8 / 255
FLAME_SIZE = 420
FLAME_TRIM_ALPHA = 6 / 255
FLAME_PADDING = 0.08


# ---------------------------------------------------------------- pure logic

def crop_box(width: int, height: int, aspect: float, focus: tuple[float, float]) -> tuple[int, int, int, int]:
    """The largest box of `aspect` (width / height) inside the image, centred
    on `focus` (shares of width and height) as far as the edges allow.
    Returns (left, top, right, bottom)."""
    if width / height > aspect:
        h = height
        w = min(width, round(height * aspect))
    else:
        w = width
        h = min(height, round(width / aspect))
    left = round(focus[0] * width - w / 2)
    top = round(focus[1] * height - h / 2)
    left = max(0, min(width - w, left))
    top = max(0, min(height - h, top))
    return left, top, left + w, top + h


def fit_width(width: int, height: int, max_width: int) -> tuple[int, int]:
    """The size to save at: shrunk to max_width if wider, never enlarged."""
    if width <= max_width:
        return width, height
    return max_width, round(height * max_width / width)


def white_point(rgb: np.ndarray, border: int = 8) -> np.ndarray:
    """The paper's colour: the median of the image's outer `border` pixels."""
    edge = np.concatenate([
        rgb[:border].reshape(-1, 3), rgb[-border:].reshape(-1, 3),
        rgb[:, :border].reshape(-1, 3), rgb[:, -border:].reshape(-1, 3),
    ])
    return np.median(edge, axis=0)


def label_regions(mask: np.ndarray) -> tuple[np.ndarray, list[tuple[int, bool]]]:
    """4-connected regions of a boolean mask. Returns a label image (-1
    outside the mask) and, per label, (pixel count, touches the border)."""
    h, w = mask.shape
    labels = np.full((h, w), -1, dtype=np.int32)
    flat_mask = mask.ravel()
    flat_labels = labels.ravel()
    info: list[tuple[int, bool]] = []
    for start in np.flatnonzero(flat_mask):
        if flat_labels[start] != -1:
            continue
        n = len(info)
        flat_labels[start] = n
        queue = deque([start])
        count, border = 0, False
        while queue:
            i = queue.popleft()
            count += 1
            y, x = divmod(int(i), w)
            if y == 0 or x == 0 or y == h - 1 or x == w - 1:
                border = True
            for j, ok in ((i - w, y > 0), (i + w, y < h - 1), (i - 1, x > 0), (i + 1, x < w - 1)):
                if ok and flat_mask[j] and flat_labels[j] == -1:
                    flat_labels[j] = n
                    queue.append(j)
        info.append((count, border))
    return labels, info


def box_blur(a: np.ndarray, radius: int) -> np.ndarray:
    """A 2D float array blurred by two passes of a (2 x radius + 1) box,
    edges repeated. Close to a Gaussian, without scipy."""
    if radius <= 0:
        return a
    out = a.astype(np.float64)
    n = 2 * radius + 1
    for axis in (0, 1):
        for _ in range(2):
            pad = [(radius, radius) if i == axis else (0, 0) for i in range(2)]
            c = np.cumsum(np.pad(out, pad, mode="edge"), axis=axis)
            c = np.insert(c, 0, 0.0, axis=axis)
            size = out.shape[axis]
            out = (np.take(c, np.arange(n, n + size), axis=axis)
                   - np.take(c, np.arange(size), axis=axis)) / n
    return out


def dilate(mask: np.ndarray, radius: int) -> np.ndarray:
    """A boolean mask grown by `radius` pixels in every direction (a square)."""
    out = mask.copy()
    h, w = mask.shape
    for dy in range(-radius, radius + 1):
        for dx in range(-radius, radius + 1):
            out[max(dy, 0):h + min(dy, 0), max(dx, 0):w + min(dx, 0)] |= \
                mask[max(-dy, 0):h + min(-dy, 0), max(-dx, 0):w + min(-dx, 0)]
    return out


def median3(a: np.ndarray) -> np.ndarray:
    """3x3 median of a 2D float array in 0..1 (to 1/255 steps), edges repeated."""
    im = Image.fromarray(np.round(np.clip(a, 0.0, 1.0) * 255).astype(np.uint8), "L")
    return np.asarray(im.filter(ImageFilter.MedianFilter(3)), dtype=np.float64) / 255


def unmix_white(rgb: np.ndarray, paper: np.ndarray, noise: float, opaque: float,
                curve: float = 1.0, grain_radius: int = 0) -> np.ndarray:
    """Watercolour on white paper (floats 0..1) to straight-alpha RGBA.

    A pixel's distance from white (1 - its lowest channel, after the paper is
    scaled to pure white) is how much paint it holds. Paint `opaque` or more
    from white is opaque; paler paint fades out (alpha ** `curve` of a linear
    ramp, measured after a 3x3 median removes the grain), and its
    colour is unmixed (1 - (1 - pixel) / alpha), so it keeps the paint's hue
    rather than turning grey or leaving a white rim. Near-white areas that
    paint and lines enclose (the sail, the sheep, the star's centre) stay
    opaque: they are white things in the picture, not paper.
    """
    q = np.clip(rgb / np.maximum(paper, 1e-6), 0.0, 1.0)
    dist = 1.0 - q.min(axis=2)
    # A median drops lone grain specks without spreading a dark line onto the
    # paper beside it (a blur would leave a light rim along every line).
    alpha = np.clip((median3(dist) - noise) / (opaque - noise), 0.0, 1.0) ** curve

    # Enclosure is judged on a blurred copy, which closes tiny gaps in faint
    # pencil lines.
    labels, info = label_regions(box_blur(dist, grain_radius) < opaque)
    enclosed = np.array([not border for _, border in info] + [False])
    # Grown by a pixel, so the lines between enclosed areas are opaque too
    # (labels of -1 index the trailing False).
    alpha[dilate(enclosed[labels], 1)] = 1.0
    # Next to paint, never less than the pixel's own distance from white: the
    # least alpha that still holds its colour (so thin lines the median
    # dropped come back). Lone specks out on the paper stay 0.
    near_paint = dilate(alpha > 0, 1)
    alpha = np.where(near_paint, np.maximum(alpha, dist), 0.0)

    safe = np.maximum(alpha, 1e-6)[..., None]
    colour = np.clip(1.0 - (1.0 - q) / safe, 0.0, 1.0)
    colour[alpha == 0] = 0.0
    return np.dstack([colour, alpha])


def unmix_black(rgb: np.ndarray, noise: float) -> np.ndarray:
    """Light on black (floats 0..1) to straight-alpha RGBA: alpha is the
    brightest channel (less the sensor noise), and the colour is the pixel
    divided by it, so a glow keeps its colour as it fades."""
    peak = rgb.max(axis=2)
    alpha = np.clip((peak - noise) / (1.0 - noise), 0.0, 1.0)
    colour = np.clip(rgb / np.maximum(peak, 1e-6)[..., None], 0.0, 1.0)
    colour[alpha == 0] = 0.0
    return np.dstack([colour, alpha])


def alpha_bbox(alpha: np.ndarray, threshold: float) -> tuple[int, int, int, int] | None:
    """(left, top, right, bottom) around every pixel with alpha above threshold."""
    ys, xs = np.nonzero(alpha > threshold)
    if len(xs) == 0:
        return None
    return int(xs.min()), int(ys.min()), int(xs.max()) + 1, int(ys.max()) + 1


def pad_box(box: tuple[int, int, int, int], pad: int, square: bool = False) -> tuple[int, int, int, int]:
    """Grow a box by `pad` on every side; if square, first grow its short side
    to match the long one, about the centre. It may reach past the image."""
    l, t, r, b = box
    if square:
        side = max(r - l, b - t)
        cx, cy = (l + r) / 2, (t + b) / 2
        l, t = round(cx - side / 2), round(cy - side / 2)
        r, b = l + side, t + side
    return l - pad, t - pad, r + pad, b + pad


def crop_rgba(rgba: np.ndarray, box: tuple[int, int, int, int]) -> np.ndarray:
    """Crop, with transparent pixels wherever the box reaches past the image."""
    l, t, r, b = box
    h, w = rgba.shape[:2]
    out = np.zeros((b - t, r - l, 4), dtype=rgba.dtype)
    sl, st, sr, sb = max(l, 0), max(t, 0), min(r, w), min(b, h)
    if sr > sl and sb > st:
        out[st - t:sb - t, sl - l:sr - l] = rgba[st:sb, sl:sr]
    return out


def fade_edges(rgba: np.ndarray, width: int) -> np.ndarray:
    """Fade alpha to 0 over the outer `width` pixels (smoothstep), so no
    straight edge can show."""
    if width <= 0:
        return rgba
    h, w = rgba.shape[:2]

    def ramp(n: int) -> np.ndarray:
        d = np.minimum(np.arange(n), np.arange(n)[::-1]) + 0.5
        t = np.clip(d / width, 0.0, 1.0)
        return t * t * (3 - 2 * t)

    out = rgba.copy()
    out[..., 3] *= np.outer(ramp(h), ramp(w))
    return out


def resize_rgba(rgba: np.ndarray, size: tuple[int, int]) -> np.ndarray:
    """Resize straight-alpha RGBA with premultiplied colour, so transparent
    pixels' colour never bleeds into the edges."""
    if (rgba.shape[1], rgba.shape[0]) == size:
        return rgba
    a = rgba[..., 3]
    planes = [rgba[..., c] * a for c in range(3)] + [a]
    out = [np.asarray(Image.fromarray(p.astype(np.float32), "F").resize(size, Image.Resampling.LANCZOS))
           for p in planes]
    alpha = np.clip(out[3], 0.0, 1.0)
    colour = np.dstack(out[:3]) / np.maximum(alpha, 1e-6)[..., None]
    colour = np.clip(colour, 0.0, 1.0)
    colour[alpha == 0] = 0.0
    return np.dstack([colour, alpha])


def to_8bit(rgba: np.ndarray) -> np.ndarray:
    """Floats 0..1 to 8-bit RGBA; fully transparent pixels become 0,0,0,0
    (they compress better and can't show)."""
    out = np.round(np.clip(rgba, 0.0, 1.0) * 255).astype(np.uint8)
    out[out[..., 3] == 0] = 0
    return out


# ---------------------------------------------------------------- build steps

def load(name: str) -> Image.Image:
    path = SOURCE / f"{name}.jpg"
    if not path.is_file():
        sys.exit(f"Missing source: {path.relative_to(ROOT)}")
    return Image.open(path).convert("RGB")


def build_photo(name: str, focus: tuple[float, float]) -> str:
    im = load(name)
    box = crop_box(im.width, im.height, PHOTO_ASPECT, focus)
    out = im.crop(box)
    size = fit_width(out.width, out.height, MAX_WIDTH)
    if size != out.size:
        out = out.resize(size, Image.Resampling.LANCZOS)
    path = OUT / f"{name}.jpg"
    out.save(path, "JPEG", quality=JPEG_QUALITY, optimize=True, progressive=True)
    return f"{path.name}: {out.width}x{out.height}, crop {box} of {im.width}x{im.height}"


def build_stories() -> str:
    im = load("stories-hero")
    rgb = np.asarray(im, dtype=np.float64) / 255
    rgba = unmix_white(rgb, white_point(rgb), PAPER_NOISE, PAINT_OPAQUE, FADE_CURVE, GRAIN_RADIUS)
    box = alpha_bbox(rgba[..., 3], TRIM_ALPHA)
    if box is None:
        sys.exit("stories-hero: nothing left after removing the paper")
    pad = round(STORY_PADDING * max(box[2] - box[0], box[3] - box[1]))
    rgba = fade_edges(crop_rgba(rgba, pad_box(box, pad)), pad)
    size = fit_width(rgba.shape[1], rgba.shape[0], MAX_WIDTH)
    rgba = resize_rgba(rgba, size)
    path = OUT / "stories-hero.png"
    Image.fromarray(to_8bit(rgba), "RGBA").save(path, optimize=True)
    return f"{path.name}: {size[0]}x{size[1]}, art {box} of {im.width}x{im.height}"


def build_flame() -> str:
    im = load("flame-intro")
    rgb = np.asarray(im, dtype=np.float64) / 255
    rgba = unmix_black(rgb, BLACK_NOISE)
    box = alpha_bbox(rgba[..., 3], FLAME_TRIM_ALPHA)
    if box is None:
        sys.exit("flame-intro: nothing left after removing the black")
    side = max(box[2] - box[0], box[3] - box[1])
    pad = round(FLAME_PADDING * side)
    rgba = fade_edges(crop_rgba(rgba, pad_box(box, pad, square=True)), pad)
    rgba = resize_rgba(rgba, (FLAME_SIZE, FLAME_SIZE))
    path = OUT / "flame-intro.png"
    Image.fromarray(to_8bit(rgba), "RGBA").save(path, optimize=True)
    return f"{path.name}: {FLAME_SIZE}x{FLAME_SIZE}, from a {side + 2 * pad}px square around {box}"


def main() -> None:
    lines = [build_photo(name, focus) for name, focus in PHOTOS.items()]
    lines.append(build_stories())
    lines.append(build_flame())
    for line in lines:
        print(line)


if __name__ == "__main__":
    main()
