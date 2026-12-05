// Screen reader labels for the building blocks. Pure, so they can be tested.

/** Page dots: "Page 2 of 3". */
export function pageDotsLabel(index: number, count: number): string {
  return `Page ${index + 1} of ${count}`;
}

/** An info card read as one button: "Bible, John 3, Pick up where you left off". */
export function infoCardLabel(caption: string, title: string, line?: string): string {
  return [caption, title, line].filter((part) => part && part.trim()).join(', ');
}
