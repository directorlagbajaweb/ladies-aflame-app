// WCAG 2.x contrast ratio, for checking theme colours in tests.

type RGBA = { r: number; g: number; b: number; a: number };

/** Parses #RGB, #RRGGBB or rgba(r,g,b,a) / rgb(r,g,b). Channels 0–255, alpha 0–1. */
export function parseColor(color: string): RGBA {
  const hex = color.trim().match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
  if (hex) {
    const h = hex[1].length === 3 ? [...hex[1]].map((c) => c + c).join('') : hex[1];
    return {
      r: parseInt(h.slice(0, 2), 16),
      g: parseInt(h.slice(2, 4), 16),
      b: parseInt(h.slice(4, 6), 16),
      a: 1,
    };
  }
  const fn = color.trim().match(/^rgba?\(([^)]+)\)$/i);
  if (fn) {
    const [r, g, b, a = 1] = fn[1].split(',').map((p) => Number(p.trim()));
    if ([r, g, b, a].every((n) => Number.isFinite(n))) return { r, g, b, a };
  }
  throw new Error(`Unsupported colour: ${color}`);
}

/** Paints `layers` in order (first is the bottom) and returns the opaque result. */
export function composite(...layers: string[]): RGBA {
  const [bottom, ...rest] = layers.map(parseColor);
  if (bottom.a !== 1) throw new Error('The bottom layer must be opaque');
  return rest.reduce(
    (under, top) => ({
      r: top.r * top.a + under.r * (1 - top.a),
      g: top.g * top.a + under.g * (1 - top.a),
      b: top.b * top.a + under.b * (1 - top.a),
      a: 1,
    }),
    bottom
  );
}

function channel(value: number): number {
  const c = value / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

export function relativeLuminance({ r, g, b }: RGBA): number {
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

/**
 * Contrast between a foreground and the background it sits on. Both may be
 * stacks of layers (bottom first); translucent colours are painted over the
 * layers below them.
 */
export function contrastRatio(foreground: string[], background: string[]): number {
  const bg = composite(...background);
  const fgLayers = foreground.map(parseColor);
  // A translucent foreground shows the background through it.
  const fg = fgLayers.reduce(
    (under, top) => ({
      r: top.r * top.a + under.r * (1 - top.a),
      g: top.g * top.a + under.g * (1 - top.a),
      b: top.b * top.a + under.b * (1 - top.a),
      a: 1,
    }),
    bg
  );
  const l1 = relativeLuminance(fg);
  const l2 = relativeLuminance(bg);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}
