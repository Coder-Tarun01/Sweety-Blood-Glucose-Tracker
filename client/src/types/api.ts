import type { TimeSlot } from '../constants/glucose';

export interface User {
  id: number;
  name: string;
  email: string;
  createdAt: string;
}

export interface AuthResponse {
  user: User;
  csrfToken: string;
  timezone: string;
  today: string;
}

export interface Reading {
  id: number;
  readingDate: string;
  timeSlot: TimeSlot;
  glucoseValue: number;
  createdAt: string;
  updatedAt: string;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNext: boolean;
  hasPrev: boolean;
}

export interface ReadingsListResponse {
  data: Reading[];
  pagination: PaginationMeta;
}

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
  readings: Reading[];
}

export interface RangeReport {
  type: 'month-to-date' | 'monthly';
  selectedDate: string;
  startDate: string;
  endDate: string;
  summary: ReportSummary;
  dailySeries: DailySeriesPoint[];
}

export interface ApiErrorPayload {
  error: string;
  code?: string;
  fieldErrors?: Record<string, string>;
}
