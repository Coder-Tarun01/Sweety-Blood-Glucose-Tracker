const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

export function isValidDateString(value: string): boolean {
  if (!DATE_REGEX.test(value)) return false;
  const [y, m, d] = value.split('-').map(Number);
  if (y < 1900 || y > 2100 || m < 1 || m > 12 || d < 1 || d > 31) return false;
  const utc = new Date(Date.UTC(y, m - 1, d));
  return (
    utc.getUTCFullYear() === y &&
    utc.getUTCMonth() === m - 1 &&
    utc.getUTCDate() === d
  );
}

/**
 * Returns local calendar date as YYYY-MM-DD (used as initial fallback before
 * server reports configured APP_TIMEZONE `today`).
 */
export function getLocalToday(): string {
  const now = new Date();
  const y = String(now.getFullYear());
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

const MONTH_NAMES_SHORT = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

const MONTH_NAMES_LONG = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

/**
 * Formats YYYY-MM-DD using pure UTC calendar math to avoid off-by-one timezone bugs.
 */
export function formatDisplayDate(dateStr: string): string {
  if (!isValidDateString(dateStr)) return dateStr;
  const [y, m, d] = dateStr.split('-').map(Number);
  return `${MONTH_NAMES_SHORT[m - 1]} ${d}, ${y}`;
}

export function formatChartDate(dateStr: string): string {
  if (!isValidDateString(dateStr)) return dateStr;
  const [, m, d] = dateStr.split('-').map(Number);
  return `${MONTH_NAMES_SHORT[m - 1]} ${d}`;
}

export function formatMonthYear(dateStr: string): string {
  if (!isValidDateString(dateStr)) return dateStr;
  const [y, m] = dateStr.split('-').map(Number);
  return `${MONTH_NAMES_LONG[m - 1]} ${y}`;
}

export function formatDateRange(startDate: string, endDate: string): string {
  if (startDate === endDate) return formatDisplayDate(startDate);
  return `${formatDisplayDate(startDate)} – ${formatDisplayDate(endDate)}`;
}

export function formatAverage(value: number | null): string {
  if (value === null) return '—';
  return value.toFixed(1);
}
