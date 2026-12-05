const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

/** "Friday, 1 January 2027", in the phone's local time. */
export function formatLongDate(timestamp: number): string {
  const d = new Date(timestamp);
  return `${WEEKDAYS[d.getDay()]}, ${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
}

/** "1:24" from seconds: an audio length. */
export function formatDuration(seconds: number): string {
  const s = Math.max(0, Math.round(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

/** "Friday, 1 January 2027 · Day 1", or only the date when there is no day. */
export function formatEntryDate(timestamp: number, day?: number): string {
  const date = formatLongDate(timestamp);
  return day === undefined ? date : `${date} · Day ${day}`;
}

/**
 * "3 December", in the phone's local time, with the year added when it isn't
 * the current year: "3 December 2026".
 */
export function formatDayMonth(timestamp: number, now: number = Date.now()): string {
  const d = new Date(timestamp);
  const short = `${d.getDate()} ${MONTHS[d.getMonth()]}`;
  return d.getFullYear() === new Date(now).getFullYear() ? short : `${short} ${d.getFullYear()}`;
}
