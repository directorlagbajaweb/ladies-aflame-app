/*
 * The Bible tab's book cards: two to a row, or one where a book name could
 * not fit. Pure, so it is tested in bookGrid.test.ts.
 */

export const BOOK_GRID = {
  // From this text scale, one column.
  oneColumnScale: 1.5,
  // Narrower windows than this (in points) get one column.
  minWidthForTwo: 360,
  // The widest single word in any book name, "Thessalonians", in the card
  // title style (Poppins SemiBold 16) at normal text size, in points; and a
  // margin for differences in text drawing between platforms. A word wider
  // than its card would break in the middle.
  longestWordWidth: 121,
  safety: 1.08,
};

type GridInput = {
  width: number;
  fontScale: number;
  /** Space on each side of the grid. */
  screenPadding: number;
  /** Space between the two columns. */
  gap: number;
  /** Padding inside each card, on each side. */
  cardPadding: number;
};

/** Two columns only when the longest book word fits a card at this text size. */
export function bookGridColumns({ width, fontScale, screenPadding, gap, cardPadding }: GridInput): 1 | 2 {
  if (fontScale >= BOOK_GRID.oneColumnScale || width < BOOK_GRID.minWidthForTwo) return 1;
  const textWidth = (width - 2 * screenPadding - gap) / 2 - 2 * cardPadding;
  return BOOK_GRID.longestWordWidth * BOOK_GRID.safety * fontScale <= textWidth ? 2 : 1;
}

/** Each card's width for that many columns. */
export function bookCardWidth(width: number, columns: 1 | 2, screenPadding: number, gap: number): number {
  const inner = width - 2 * screenPadding;
  return columns === 1 ? inner : (inner - gap) / 2;
}

/**
 * The most book names may grow with large text (maxFontSizeMultiplier), so
 * the longest word still fits a card of this text width without breaking.
 * Never below 1: at normal size every name fits any supported phone.
 */
export function bookNameMaxScale(cardTextWidth: number): number {
  const fit = cardTextWidth / (BOOK_GRID.longestWordWidth * BOOK_GRID.safety);
  return Math.max(1, Math.floor(fit * 100) / 100);
}
