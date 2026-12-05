// Test-only: advance widths from a TrueType font file, read straight from its
// head, hhea, hmtx and cmap (format 4) tables. Not used by the app.

declare const require: (id: string) => unknown;
const { readFileSync } = require('fs') as { readFileSync(path: string): Uint8Array };

/** Width of `text` in ems (kerning left out, which only narrows Poppins pairs). */
export function textWidthInEms(fontPath: string, text: string): number {
  const bytes = readFileSync(fontPath);
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const u16 = (o: number) => view.getUint16(o);
  const tables = new Map<string, number>();
  for (let i = 0; i < u16(4); i++) {
    const at = 12 + 16 * i;
    const tag = String.fromCharCode(...bytes.slice(at, at + 4));
    tables.set(tag, view.getUint32(at + 8));
  }
  const table = (tag: string) => {
    const at = tables.get(tag);
    if (at === undefined) throw new Error(`No ${tag} table`);
    return at;
  };
  const unitsPerEm = u16(table('head') + 18);
  const metrics = u16(table('hhea') + 34);
  const advance = (glyph: number) => u16(table('hmtx') + 4 * Math.min(glyph, metrics - 1));

  // The first Unicode (format 4) cmap subtable.
  const cmap = table('cmap');
  let sub = -1;
  for (let i = 0; i < u16(cmap + 2) && sub < 0; i++) {
    const at = cmap + view.getUint32(cmap + 4 + 8 * i + 4);
    if (u16(at) === 4) sub = at;
  }
  if (sub < 0) throw new Error('No format 4 cmap');
  const segments = u16(sub + 6) / 2;
  const ends = sub + 14;
  const starts = ends + 2 * segments + 2;
  const deltas = starts + 2 * segments;
  const ranges = deltas + 2 * segments;
  const glyphFor = (code: number) => {
    for (let s = 0; s < segments; s++) {
      if (code > u16(ends + 2 * s)) continue;
      const start = u16(starts + 2 * s);
      if (code < start) return 0;
      const delta = view.getInt16(deltas + 2 * s);
      const range = u16(ranges + 2 * s);
      if (range === 0) return (code + delta) & 0xffff;
      const glyph = u16(ranges + 2 * s + range + 2 * (code - start));
      return glyph === 0 ? 0 : (glyph + delta) & 0xffff;
    }
    return 0;
  };
  let units = 0;
  for (const char of text) units += advance(glyphFor(char.codePointAt(0)!));
  return units / unitsPerEm;
}
