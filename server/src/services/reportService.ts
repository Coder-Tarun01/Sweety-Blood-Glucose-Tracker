import {
  getDailySeriesForRange,
  getReadingsForDateChronological,
  getReportSummaryForRange,
  toReadingDTO,
  type ReadingDTO,
} from '../repositories/readingRepository.js';
import {
  getDailyRange,
  getMonthToDateRange,
  getPreviousMonthRange,
  roundToOneDecimal,
} from '../utils/dates.js';

export interface ReportSummary {
  highest: number | null;
  lowest: number | null;
  average: number | null;
  count: number;
}

export interface DailySeriesPoint {
  date: string;
  average: number;
  highest: number;
  lowest: number;
  count: number;
}

export interface DailyReport {
  type: 'daily';
  selectedDate: string;
  startDate: string;
  endDate: string;
  summary: ReportSummary;
  readings: ReadingDTO[];
}

export interface RangeReport {
  type: 'month-to-date' | 'monthly';
  selectedDate: string;
  startDate: string;
  endDate: string;
  summary: ReportSummary;
  dailySeries: DailySeriesPoint[];
}

function mapSummary(row: {
  count: string;
  highest: number | null;
  lowest: number | null;
  average: string | null;
}): ReportSummary {
  const count = Number(row.count);
  if (count === 0) {
    return {
      highest: null,
      lowest: null,
      average: null,
      count: 0,
    };
  }
  return {
    highest: row.highest,
    lowest: row.lowest,
    average: row.average === null ? null : roundToOneDecimal(Number(row.average)),
    count,
  };
}

export async function getDailyReport(
  userId: number,
  selectedDate: string
): Promise<DailyReport> {
  const { startDate, endDate } = getDailyRange(selectedDate);
  const [summaryRow, readingRows] = await Promise.all([
    getReportSummaryForRange(userId, startDate, endDate),
    getReadingsForDateChronological(userId, selectedDate),
  ]);

  return {
    type: 'daily',
    selectedDate,
    startDate,
    endDate,
    summary: mapSummary(summaryRow),
    readings: readingRows.map(toReadingDTO),
  };
}

export async function getMonthToDateReport(
  userId: number,
  selectedDate: string
): Promise<RangeReport> {
  const { startDate, endDate } = getMonthToDateRange(selectedDate);
  const [summaryRow, seriesRows] = await Promise.all([
    getReportSummaryForRange(userId, startDate, endDate),
    getDailySeriesForRange(userId, startDate, endDate),
  ]);

  return {
    type: 'month-to-date',
    selectedDate,
    startDate,
    endDate,
    summary: mapSummary(summaryRow),
    dailySeries: seriesRows.map((row) => ({
      date: row.reading_date,
      average: roundToOneDecimal(Number(row.average)),
      highest: row.highest,
      lowest: row.lowest,
      count: Number(row.count),
    })),
  };
}

export async function getMonthlyReport(
  userId: number,
  selectedDate: string
): Promise<RangeReport> {
  const { startDate, endDate } = getPreviousMonthRange(selectedDate);
  const [summaryRow, seriesRows] = await Promise.all([
    getReportSummaryForRange(userId, startDate, endDate),
    getDailySeriesForRange(userId, startDate, endDate),
  ]);

  return {
    type: 'monthly',
    selectedDate,
    startDate,
    endDate,
    summary: mapSummary(summaryRow),
    dailySeries: seriesRows.map((row) => ({
      date: row.reading_date,
      average: roundToOneDecimal(Number(row.average)),
      highest: row.highest,
      lowest: row.lowest,
      count: Number(row.count),
    })),
  };
}
