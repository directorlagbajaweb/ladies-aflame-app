// A passage's text: plain words, with KJV quotes in *asterisks* shown in
// italics. The build script refuses any other markup.

export type TextSegment = { text: string; italic: boolean };

/** "He said, *Rejoice with me.* Then…" → plain, italic, plain. An unmatched * stays as text. */
export function passageSegments(text: string): TextSegment[] {
  const parts = text.split('*');
  if (parts.length % 2 === 0) return [{ text, italic: false }];
  return parts
    .map((part, i) => ({ text: part, italic: i % 2 === 1 }))
    .filter((s) => s.text.length > 0);
}

/** For screen readers and search: the text without asterisks. */
export function plainText(text: string): string {
  return passageSegments(text).map((s) => s.text).join('');
}
