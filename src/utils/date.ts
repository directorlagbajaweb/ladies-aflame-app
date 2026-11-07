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

/** "Friday, 1 January 2027 · Day 1", or only the date when there is no day. */
export function formatEntryDate(timestamp: number, day?: number): string {
  const date = formatLongDate(timestamp);
  return day === undefined ? date : `${date} · Day ${day}`;
}
