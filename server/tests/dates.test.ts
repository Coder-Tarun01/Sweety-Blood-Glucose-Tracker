import { describe, expect, it } from 'vitest';
import {
  getDailyRange,
  getMonthToDateRange,
  getPreviousMonthRange,
  isValidDateString,
  roundToOneDecimal,
} from '../src/utils/dates.js';

describe('calendar date utilities', () => {
  it('validates real Gregorian dates and rejects impossible ones', () => {
    expect(isValidDateString('2026-10-15')).toBe(true);
    expect(isValidDateString('2024-02-29')).toBe(true); // leap year
    expect(isValidDateString('2026-02-29')).toBe(false); // non-leap year
    expect(isValidDateString('2026-02-30')).toBe(false);
    expect(isValidDateString('2026-13-01')).toBe(false);
    expect(isValidDateString('2026-00-10')).toBe(false);
    expect(isValidDateString('15-10-2026')).toBe(false);
    expect(isValidDateString('')).toBe(false);
  });

  it('computes daily, month-to-date, and previous-month ranges for Oct 15, 2026', () => {
    expect(getDailyRange('2026-10-15')).toEqual({
      startDate: '2026-10-15',
      endDate: '2026-10-15',
    });
    expect(getMonthToDateRange('2026-10-15')).toEqual({
      startDate: '2026-10-01',
      endDate: '2026-10-15',
    });
    expect(getPreviousMonthRange('2026-10-15')).toEqual({
      startDate: '2026-09-01',
      endDate: '2026-09-30',
    });
  });

  it('handles January -> December year rollover accurately', () => {
    expect(getPreviousMonthRange('2026-01-15')).toEqual({
      startDate: '2025-12-01',
      endDate: '2025-12-31',
    });
  });

  it('handles leap-year and non-leap-year February accurately', () => {
    expect(getPreviousMonthRange('2024-03-10')).toEqual({
      startDate: '2024-02-01',
      endDate: '2024-02-29',
    });
    expect(getPreviousMonthRange('2026-03-10')).toEqual({
      startDate: '2026-02-01',
      endDate: '2026-02-28',
    });
  });

  it('handles 31-day previous months', () => {
    expect(getPreviousMonthRange('2026-08-05')).toEqual({
      startDate: '2026-07-01',
      endDate: '2026-07-31',
    });
  });

  it('rounds averages to exactly one decimal place', () => {
    expect(roundToOneDecimal(100)).toBe(100);
    expect(roundToOneDecimal(112.34)).toBe(112.3);
    expect(roundToOneDecimal(112.35)).toBe(112.4);
    expect(roundToOneDecimal(103.666666)).toBe(103.7);
  });
});
