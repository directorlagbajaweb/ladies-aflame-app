#!/usr/bin/env python3
"""Build every logo, icon and splash image from assets/brand/logo-source.png.

    python3 scripts/build-brand-assets.py

Re-run it after replacing logo-source.png with a larger original; every file
below is regenerated. The source is only read, never written.

Needs Pillow and numpy for Python 3 (not npm packages; nothing is added to
package.json). Install with `python3 -m pip install pillow numpy` if missing.

The source is the logo on solid black. The black is turned into transparency
by "unmixing": an edge pixel on black is (alpha x its shape's solid colour), so
it gets that solid colour back with a matching alpha. That leaves no dark
fringe when the logo is shown on any background.

Outputs (assets/images/ unless noted):
  logo-mark.png                 butterfly-and-leaf mark, transparent, native size
  logo-full.png                 mark + name + tagline, transparent, source size
  icon.png                      1024x1024, mark on the berry BACKGROUND, RGB with no alpha
  android-icon-foreground.png   1024x1024, mark inside the adaptive-icon safe zone
  android-icon-monochrome.png   1024x1024, the same as a white silhouette
  notification-icon.png         96x96, the mark as a white silhouette (Android
                                notification small icon, expo-notifications plugin)
  favicon.png                   48x48, mark, transparent
  src/constants/brand-assets.ts logo-mark.png's pixel size, for the in-app logo

Google Play graphics (assets/store/, for Play Console; not part of the app):
  play-icon-512.png             512x512, the same design as icon.png, RGB with no alpha
  play-feature-graphic.png      1024x500, the full logo and FEATURE_LINE on the berry
                                BACKGROUND, RGB with no alpha (Poppins Medium, read from
                                node_modules/@expo-google-fonts/poppins)
"""

from __future__ import annotations

import json
import math
import struct
import sys
from collections import deque
from pathlib import Path

try:
    import numpy as np
    from PIL import Image, ImageDraw, ImageFont
except ImportError as e:  # pragma: no cover
    sys.exit(f"Missing {e.name}. Install it with: python3 -m pip install pillow numpy")

ROOT = Path(__file__).resolve().parent.parent
SOURCE = ROOT / "assets/brand/logo-source.png"
OUT = ROOT / "assets/images"
TS_OUT = ROOT / "src/constants/brand-assets.ts"
APP_JSON = ROOT / "app.json"
STORE_OUT = ROOT / "assets/store"
FEATURE_FONT = ROOT / "node_modules/@expo-google-fonts/poppins/500Medium/Poppins_500Medium.ttf"

# The app's berry background (COLORS.background), behind the icons and splash.
BACKGROUND = "#1C0A16"
TEXT_COLOUR = "#FFFFFF"

STORE_ICON_SIZE = 512
FEATURE_SIZE = (1024, 500)
FEATURE_LINE = "Daily devotionals, the KJV Bible and Bible stories"
FEATURE_LOGO_WIDTH = 0.62        # the full logo's width as a share of the graphic
FEATURE_TEXT_SIZE = 34           # px, lowered if the line would pass FEATURE_TEXT_WIDTH
FEATURE_TEXT_WIDTH = 0.86        # widest the line may be, as a share of the graphic
FEATURE_GAP = 34                 # px between the logo and the line

ICON_SIZE = 1024
ICON_MARK_HEIGHT = 0.70          # mark height as a share of the iOS icon
ADAPTIVE_SAFE = 66 / 108         # Android adaptive icon safe circle (diameter / canvas)
FAVICON_SIZE = 48
NOTIFICATION_ICON_SIZE = 96      # expo-notifications: 96x96, all white with transparency
NOTIFICATION_ICON_SHARE = 20 / 24  # Android small icons: 20dp of content in a 24dp square
FAVICON_PADDING = 2              # px on each side
MARK_PADDING = 0.04              # logo-mark.png padding, as a share of the mark's height
SPLASH_ANDROID_CIRCLE_DP = 192   # Android 12+ splash icon: visible circle (no icon background)

# The source's black has faint noise (up to 13/255). Anything this dark is background.
NOISE_FLOOR = 14 / 255
# Shapes are found from their solid core; their soft edges are added back after.
SHAPE_ALPHA = 0.5
# A shape belongs to the mark if it is at least this share of the largest shape.
# Letters are each under 4% of the mark's big leaf; the pink petal is 35%.
MARK_MIN_SHARE = 0.15
# Two pixels are "the same colour at different brightness" above this cosine.
SAME_HUE_COS = 0.995
# A matched solid colour must be at least this bright, relative to the
# brightest nearby pixel. (The darkest real colour, the olive shadow, is 0.54
# of the lime beside it.)
SOLID_SHARE = 0.45
# No colour in the logo is darker than this (the olive shadow is 138/255).
MIN_SOLID = 100 / 255


# ---------------------------------------------------------------- pure logic

def unmix_black(rgb: np.ndarray, radius: int) -> np.ndarray:
    """Turn a logo on black into straight-alpha RGBA (all floats 0..1).

    Pixels near the black background are edge pixels: each takes the colour of
    the brightest nearby pixel with the same hue (its solid colour C), and alpha
    = how much of C it holds. Pixels away from the black are solid (alpha 1).
    """
    h, w, _ = rgb.shape
    bright = rgb.max(axis=2)
    length = np.sqrt((rgb * rgb).sum(axis=2)) + 1e-9
    unit = rgb / length[..., None]

    best = rgb.copy()
    best_bright = bright.copy()
    local_max = bright.copy()
    dark = bright <= NOISE_FLOOR
    near_bg = bright < MIN_SOLID  # dimmer than any real colour: an edge

    pad = ((radius, radius), (radius, radius))
    rgb_p = np.pad(rgb, pad + ((0, 0),))
    unit_p = np.pad(unit, pad + ((0, 0),))
    bright_p = np.pad(bright, pad)
    dark_p = np.pad(dark, pad, constant_values=True)
    for dy in range(-radius, radius + 1):
        for dx in range(-radius, radius + 1):
            if dy * dy + dx * dx > radius * radius:
                continue
            ys, xs = slice(radius + dy, radius + dy + h), slice(radius + dx, radius + dx + w)
            q, qb = rgb_p[ys, xs], bright_p[ys, xs]
            near_bg |= dark_p[ys, xs]
            local_max = np.maximum(local_max, qb)
            same_hue = (unit * unit_p[ys, xs]).sum(axis=2) >= SAME_HUE_COS
            better = same_hue & (qb > best_bright)
            best[better] = q[better]
            best_bright[better] = qb[better]

    # No solid same-hue neighbour (a pixel where two colours and black meet, or
    # faint noise whose "match" is only more noise): assume its own hue at the
    # local brightness.
    weak = (best_bright < SOLID_SHARE * local_max) | (best_bright < MIN_SOLID)
    alone = (weak | (best_bright <= bright)) & (local_max > bright * 1.15) & (bright > 0)
    scale = np.where(alone, local_max / np.maximum(bright, 1e-9), 1.0)
    best = np.where(alone[..., None], rgb * scale[..., None], best)

    denom = (best * best).sum(axis=2)
    alpha = np.where(denom > 0, (rgb * best).sum(axis=2) / np.maximum(denom, 1e-12), 0.0)
    alpha = np.clip(alpha, 0.0, 1.0)
    alpha = np.where(near_bg, alpha, 1.0)
    alpha = np.where(dark, 0.0, alpha)
    colour = np.where(near_bg[..., None], np.clip(best, 0, 1), rgb)
    colour = np.where(alpha[..., None] > 0, colour, 0.0)
    return np.dstack([colour, alpha])


def label_shapes(mask: np.ndarray) -> tuple[np.ndarray, list[int]]:
    """8-connected labelling. Returns (labels with 0 = empty, size of each label)."""
    h, w = mask.shape
    labels = np.zeros((h, w), dtype=np.int32)
    sizes = [0]
    flat = mask.ravel()
    lab = labels.ravel()
    for start in np.flatnonzero(flat):
        if lab[start]:
            continue
        n = len(sizes)
        lab[start] = n
        count = 0
        queue = deque([start])
        while queue:
            i = queue.popleft()
            count += 1
            y, x = divmod(i, w)
            for dy in (-1, 0, 1):
                yy = y + dy
                if yy < 0 or yy >= h:
                    continue
                for dx in (-1, 0, 1):
                    xx = x + dx
                    if 0 <= xx < w:
                        j = yy * w + xx
                        if flat[j] and not lab[j]:
                            lab[j] = n
                            queue.append(j)
        sizes.append(count)
    return labels, sizes


def mark_labels(sizes: list[int]) -> list[int]:
    """Labels that make up the mark: every shape at least MARK_MIN_SHARE of the largest."""
    largest = max(sizes[1:])
    return [i for i in range(1, len(sizes)) if sizes[i] >= MARK_MIN_SHARE * largest]


def dilate(mask: np.ndarray, r: int) -> np.ndarray:
    out = mask.copy()
    p = np.pad(mask, r)
    h, w = mask.shape
    for dy in range(-r, r + 1):
        for dx in range(-r, r + 1):
            out |= p[r + dy:r + dy + h, r + dx:r + dx + w]
    return out


def bbox(alpha: np.ndarray, threshold: float = 0.0) -> tuple[int, int, int, int]:
    """(x0, y0, x1, y1), end-exclusive, of pixels with alpha > threshold."""
    ys, xs = np.nonzero(alpha > threshold)
    return int(xs.min()), int(ys.min()), int(xs.max()) + 1, int(ys.max()) + 1


def max_radius(alpha: np.ndarray, cx: float, cy: float, threshold: float = 0.02) -> float:
    """Furthest visible pixel corner from (cx, cy), in pixels."""
    ys, xs = np.nonzero(alpha > threshold)
    dx = np.maximum(np.abs(xs - cx), np.abs(xs + 1 - cx))
    dy = np.maximum(np.abs(ys - cy), np.abs(ys + 1 - cy))
    return float(np.sqrt(dx * dx + dy * dy).max())


def circle_fit_scale(radius_px: float, canvas: int, share: float, margin_px: float = 0) -> float:
    """Scale that puts the furthest visible pixel on a circle `share` of the canvas
    wide, `margin_px` inside it (resampling spreads edges by a pixel or two)."""
    return (canvas * share / 2 - margin_px) / radius_px


def android_splash_max_width(img_w: int, img_h: int, radius_px: float) -> int:
    """Largest splash imageWidth (dp) that keeps the image inside Android 12+'s 192dp circle.

    The config plugin fits the image inside an imageWidth x imageWidth box
    (contain), so 1 image pixel = imageWidth / max(w, h) dp.
    """
    return math.floor((SPLASH_ANDROID_CIRCLE_DP / 2) * max(img_w, img_h) / radius_px)


def hex_rgb(colour: str) -> np.ndarray:
    """"#1C0A16" -> floats 0..1."""
    h = colour.lstrip("#")
    return np.array([int(h[i:i + 2], 16) for i in (0, 2, 4)]) / 255.0


def on_background(rgba: np.ndarray, background: str) -> np.ndarray:
    """Straight-alpha RGBA over a solid colour, as RGB (floats 0..1)."""
    a = rgba[..., 3:4]
    return rgba[..., :3] * a + hex_rgb(background) * (1 - a)


def feature_layout(logo_w: int, logo_h: int, text_h: int, size: tuple[int, int] = FEATURE_SIZE,
                   gap: int = FEATURE_GAP) -> tuple[int, int, int]:
    """(logo x, logo y, text centre y): the logo and the line as one block, centred."""
    w, h = size
    block = logo_h + gap + text_h
    top = (h - block) // 2
    return (w - logo_w) // 2, top, top + logo_h + gap + text_h // 2


def png_colour_type(path: Path) -> tuple[int, bool]:
    """(IHDR colour type, has a tRNS chunk). Type 2 = RGB with no alpha channel."""
    data = path.read_bytes()
    assert data[:8] == b"\x89PNG\r\n\x1a\n", f"{path} is not a PNG"
    colour_type = data[25]
    pos, has_trns = 8, False
    while pos < len(data):
        length, kind = struct.unpack(">I4s", data[pos:pos + 8])
        has_trns |= kind == b"tRNS"
        pos += 12 + length
    return colour_type, has_trns


# ---------------------------------------------------------------- imaging

def resize(rgba: np.ndarray, w: int, h: int) -> np.ndarray:
    """Lanczos resize in premultiplied float, so edges get no dark or coloured halo."""
    a = rgba[..., 3]
    chans = [rgba[..., i] * a for i in range(3)] + [a]
    out = []
    for c in chans:
        im = Image.fromarray(c.astype(np.float32), mode="F")
        out.append(np.asarray(im.resize((w, h), Image.Resampling.LANCZOS)))
    pre = np.dstack(out)
    # Divide before clipping: Lanczos overshoots colour and alpha by the same
    # factor, so the ratio (the real colour) stays exact.
    alpha = pre[..., 3]
    rgb = np.where(alpha[..., None] > 1e-3, pre[..., :3] / np.maximum(alpha[..., None], 1e-3), 0.0)
    return np.dstack([np.clip(rgb, 0, 1), np.clip(alpha, 0, 1)])


def place(rgba: np.ndarray, canvas: int, scale: float) -> np.ndarray:
    """Scale `rgba` and centre it on a transparent square canvas."""
    h, w = rgba.shape[:2]
    nw, nh = max(1, round(w * scale)), max(1, round(h * scale))
    small = resize(rgba, nw, nh)
    out = np.zeros((canvas, canvas, 4))
    x0, y0 = (canvas - nw) // 2, (canvas - nh) // 2
    out[y0:y0 + nh, x0:x0 + nw] = small
    return out


def silhouette(rgba: np.ndarray) -> np.ndarray:
    """Every visible pixel white, keeping its alpha (Android monochrome icons)."""
    out = rgba.copy()
    out[..., :3] = np.where(out[..., 3:4] > 0, 1.0, 0.0)
    return out


def notification_icon(tight: np.ndarray) -> np.ndarray:
    """The mark as a white silhouette, fitted inside Android's 20dp-in-24dp area."""
    th, tw = tight.shape[:2]
    scale = NOTIFICATION_ICON_SIZE * NOTIFICATION_ICON_SHARE / max(tw, th)
    return silhouette(place(tight, NOTIFICATION_ICON_SIZE, scale))


def save_rgba(rgba: np.ndarray, path: Path) -> None:
    Image.fromarray(np.round(rgba * 255).astype(np.uint8), mode="RGBA").save(path, optimize=True)


def save_on_background(rgba: np.ndarray, path: Path, background: str = BACKGROUND) -> None:
    rgb = on_background(rgba, background)
    Image.fromarray(np.round(rgb * 255).astype(np.uint8), mode="RGB").save(path, optimize=True)
    colour_type, has_trns = png_colour_type(path)
    assert colour_type == 2 and not has_trns, f"{path.name} must be RGB with no alpha"


def feature_graphic(full: np.ndarray, font_path: Path = FEATURE_FONT) -> Image.Image:
    """The full logo above FEATURE_LINE, centred on the berry background."""
    x0, y0, x1, y1 = bbox(full[..., 3], 0.02)
    logo = full[y0:y1, x0:x1]
    w, h = FEATURE_SIZE
    logo_w = round(w * FEATURE_LOGO_WIDTH)
    logo_h = round(logo.shape[0] * logo_w / logo.shape[1])
    logo = resize(logo, logo_w, logo_h)

    size = FEATURE_TEXT_SIZE
    font = ImageFont.truetype(str(font_path), size)
    while font.getlength(FEATURE_LINE) > w * FEATURE_TEXT_WIDTH:
        size -= 1
        font = ImageFont.truetype(str(font_path), size)
    ascent, descent = font.getmetrics()
    lx, ly, text_y = feature_layout(logo_w, logo_h, ascent + descent)

    canvas = np.zeros((h, w, 4))
    canvas[ly:ly + logo_h, lx:lx + logo_w] = logo
    img = Image.fromarray(np.round(on_background(canvas, BACKGROUND) * 255).astype(np.uint8), mode="RGB")
    ImageDraw.Draw(img).text((w / 2, text_y), FEATURE_LINE, font=font, fill=TEXT_COLOUR, anchor="mm")
    return img


def main() -> None:
    src = Image.open(SOURCE)
    sw, sh = src.size
    rgb = np.asarray(src.convert("RGB"), dtype=np.float64) / 255.0
    radius = max(2, round(3 * sw / 1280))  # edge width grows with the source size
    full = unmix_black(rgb, radius)

    labels, sizes = label_shapes(full[..., 3] > SHAPE_ALPHA)
    keep = mark_labels(sizes)
    in_mark = np.isin(labels, keep)
    other = (labels > 0) & ~in_mark
    mark_area = dilate(in_mark, radius + 1) & ~dilate(other, 1)
    mark = full.copy()
    mark[..., 3] *= mark_area
    x0, y0, x1, y1 = bbox(mark[..., 3], 0.0)
    tight = mark[y0:y1, x0:x1]
    th, tw = tight.shape[:2]
    print(f"source {sw}x{sh}; {len(sizes) - 1} shapes, {len(keep)} in the mark")
    print(f"mark: x {x0}-{x1 - 1}, y {y0}-{y1 - 1}  ->  {tw}x{th}px")
    edges = [n for n, hit in (("left", x0 == 0), ("top", y0 == 0), ("right", x1 == sw), ("bottom", y1 == sh)) if hit]
    full_box = bbox(full[..., 3], SHAPE_ALPHA)
    full_edges = [n for n, hit in (("left", full_box[0] == 0), ("top", full_box[1] == 0),
                                   ("right", full_box[2] == sw), ("bottom", full_box[3] == sh)) if hit]
    print("mark touches the source edge:", ", ".join(edges) or "no")
    print("logo touches the source edge:", ", ".join(full_edges) or "no")

    OUT.mkdir(parents=True, exist_ok=True)

    # logo-full.png: everything, source size.
    save_rgba(full, OUT / "logo-full.png")

    # logo-mark.png: tight crop plus padding, native pixels (no resampling).
    pad = round(MARK_PADDING * th)
    padded = np.zeros((th + 2 * pad, tw + 2 * pad, 4))
    padded[pad:pad + th, pad:pad + tw] = tight
    save_rgba(padded, OUT / "logo-mark.png")
    mh, mw = padded.shape[:2]

    # icon.png: mark at 70% of the height, centred on the berry, no alpha channel.
    icon_scale = ICON_SIZE * ICON_MARK_HEIGHT / th
    save_on_background(place(tight, ICON_SIZE, icon_scale), OUT / "icon.png")

    # Google Play: the store icon (the same design) and the feature graphic.
    STORE_OUT.mkdir(parents=True, exist_ok=True)
    store_scale = STORE_ICON_SIZE * ICON_MARK_HEIGHT / th
    save_on_background(place(tight, STORE_ICON_SIZE, store_scale), STORE_OUT / "play-icon-512.png")
    feature = STORE_OUT / "play-feature-graphic.png"
    feature_graphic(full).save(feature, optimize=True)
    colour_type, has_trns = png_colour_type(feature)
    assert colour_type == 2 and not has_trns, "the feature graphic must be RGB with no alpha"

    # Android adaptive icon: furthest visible pixel on the safe circle.
    r = max_radius(tight[..., 3], tw / 2, th / 2)
    fg_scale = circle_fit_scale(r, ICON_SIZE, ADAPTIVE_SAFE, margin_px=3)
    fg = place(tight, ICON_SIZE, fg_scale)
    save_rgba(fg, OUT / "android-icon-foreground.png")
    save_rgba(silhouette(fg), OUT / "android-icon-monochrome.png")

    # Android notification small icon.
    save_rgba(notification_icon(tight), OUT / "notification-icon.png")

    # favicon.png
    fav_scale = (FAVICON_SIZE - 2 * FAVICON_PADDING) / max(tw, th)
    save_rgba(place(tight, FAVICON_SIZE, fav_scale), OUT / "favicon.png")

    # Size of logo-mark.png for the in-app logo.
    TS_OUT.write_text(
        "// Generated by scripts/build-brand-assets.py. Do not edit.\n"
        "// Pixel size of assets/images/logo-mark.png, so the in-app logo keeps its shape.\n"
        f"export const LOGO_MARK_SIZE = {{ width: {mw}, height: {mh} }} as const;\n"
    )

    # Android splash: logo-mark.png must stay inside the 192dp circle.
    splash_max = android_splash_max_width(mw, mh, max_radius(padded[..., 3], mw / 2, mh / 2))
    print(f"icon.png: mark {th}px -> {round(th * icon_scale)}px (x{icon_scale:.2f})")
    print(f"adaptive foreground: mark {round(th * fg_scale)}px tall (x{fg_scale:.2f})")
    print(f"logo-mark.png {mw}x{mh}; Android splash imageWidth must be <= {splash_max}")
    if icon_scale > 1:
        print(f"note: the icon upscales the mark. A sharp 1024px icon needs the mark at least "
              f"{math.ceil(ICON_SIZE * ICON_MARK_HEIGHT)}px tall in the source "
              f"(source about {math.ceil(sw * icon_scale)}x{math.ceil(sh * icon_scale)}).")

    plugin = next((p for p in json.loads(APP_JSON.read_text())["expo"].get("plugins", [])
                   if isinstance(p, list) and p[0] == "expo-splash-screen"), None)
    width = plugin and plugin[1].get("android", {}).get("imageWidth")
    if width and width > splash_max:
        print(f"WARNING: app.json android splash imageWidth {width} > {splash_max}; "
              "Android 12+ will cut off the edges of the mark.")


if __name__ == "__main__":
    main()
