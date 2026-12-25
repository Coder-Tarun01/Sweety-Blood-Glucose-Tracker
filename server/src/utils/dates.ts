const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Validates that a string is a real Gregorian calendar date in YYYY-MM-DD format.
 * Rejects impossible dates like 2026-02-30 or 2026-13-01.
 */
export function isValidDateString(value: string): boolean {
  if (!DATE_REGEX.test(value)) return false;
  const [yearStr, monthStr, dayStr] = value.split('-');
  const year = Number(yearStr);
  const month = Number(monthStr);
  const day = Number(dayStr);

  if (!Number.isInteger(year) || year < 1900 || year > 2100) return false;
  if (!Number.isInteger(month) || month < 1 || month > 12) return false;
  if (!Number.isInteger(day) || day < 1 || day > 31) return false;

  const utcDate = new Date(Date.UTC(year, month - 1, day));
  return (
    utcDate.getUTCFullYear() === year &&
    utcDate.getUTCMonth() === month - 1 &&
    utcDate.getUTCDate() === day
  );
}

/**
 * Returns today's calendar date (YYYY-MM-DD) in the given IANA timezone.
 */
export function getTodayDateString(timeZone = 'UTC', now: Date = new Date()): string {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  const parts = formatter.formatToParts(now);
  const year = parts.find((p) => p.type === 'year')?.value;
  const month = parts.find((p) => p.type === 'month')?.value;
  const day = parts.find((p) => p.type === 'day')?.value;
  return `${year}-${month}-${day}`;
}

export function formatUtcDate(year: number, month: number, day: number): string {
  const y = String(year).padStart(4, '0');
  const m = String(month).padStart(2, '0');
  const d = String(day).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getDaysInMonth(year: number, month: number): number {
  // Day 0 of the following month returns the last day of `month` (1-indexed).
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

export interface DateRange {
  startDate: string;
  endDate: string;
}

export function getDailyRange(selectedDate: string): DateRange {
  return {
    startDate: selectedDate,
    endDate: selectedDate,
  };
}

export function getMonthToDateRange(selectedDate: string): DateRange {
  const [yearStr, monthStr] = selectedDate.split('-');
  return {
    startDate: formatUtcDate(Number(yearStr), Number(monthStr), 1),
    endDate: selectedDate,
  };
}

/**
 * Returns the ENTIRE previous calendar month relative to `selectedDate`.
 * Correctly handles Jan -> Dec year rollover and leap years (28/29/30/31 days).
 */
export function getPreviousMonthRange(selectedDate: string): DateRange {
  const [yearStr, monthStr] = selectedDate.split('-');
  const year = Number(yearStr);
  const month = Number(monthStr);

  const prevYear = month === 1 ? year - 1 : year;
  const prevMonth = month === 1 ? 12 : month - 1;
  const lastDay = getDaysInMonth(prevYear, prevMonth);

  return {
    startDate: formatUtcDate(prevYear, prevMonth, 1),
    endDate: formatUtcDate(prevYear, prevMonth, lastDay),
  };
}

/**
 * Returns a date shifted by `deltaDays` calendar days from `dateStr`.
 */
export function shiftDateString(dateStr: string, deltaDays: number): string {
  const [yearStr, monthStr, dayStr] = dateStr.split('-');
  const utc = new Date(
    Date.UTC(Number(yearStr), Number(monthStr) - 1, Number(dayStr) + deltaDays)
  );
  return formatUtcDate(
    utc.getUTCFullYear(),
    utc.getUTCMonth() + 1,
    utc.getUTCDate()
  );
}

/**
 * Rounds a number to exactly one decimal place (returns number, e.g. 112.5).
 */
export function roundToOneDecimal(value: number): number {
  return Math.round((value + Number.EPSILON) * 10) / 10;
}
