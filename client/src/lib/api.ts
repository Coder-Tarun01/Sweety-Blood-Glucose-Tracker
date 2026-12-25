import type {
  ApiErrorPayload,
  AuthResponse,
  DailyReport,
  RangeReport,
  Reading,
  ReadingsListResponse,
} from '../types/api';
import type { TimeSlot } from '../constants/glucose';

const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api';

let inMemoryCsrfToken: string | null = null;

export function setCsrfToken(token: string | null): void {
  inMemoryCsrfToken = token;
}

function getCookieValue(name: string): string | null {
  if (typeof document === 'undefined') return null;
  const match = document.cookie
    .split('; ')
    .find((row) => row.startsWith(`${name}=`));
  return match ? decodeURIComponent(match.split('=').slice(1).join('=')) : null;
}

function getCsrfToken(): string | null {
  return inMemoryCsrfToken || getCookieValue('sweety_csrf');
}

export class ApiError extends Error {
  public readonly status: number;
  public readonly code?: string;
  public readonly fieldErrors?: Record<string, string>;

  constructor(
    status: number,
    message: string,
    code?: string,
    fieldErrors?: Record<string, string>
  ) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.fieldErrors = fieldErrors;
  }
}

async function request<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const method = (options.method || 'GET').toUpperCase();
  const headers = new Headers(options.headers);

  if (options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  if (!['GET', 'HEAD', 'OPTIONS'].includes(method)) {
    const csrf = getCsrfToken();
    if (csrf) {
      headers.set('X-CSRF-Token', csrf);
    }
  }

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    method,
    headers,
    credentials: 'include',
  });

  if (response.status === 204) {
    return undefined as T;
  }

  let data: unknown = null;
  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    data = await response.json();
  }

  if (!response.ok) {
    const errPayload = (data || {}) as Partial<ApiErrorPayload>;
    throw new ApiError(
      response.status,
      errPayload.error || 'Request failed. Please try again.',
      errPayload.code,
      errPayload.fieldErrors
    );
  }

  return data as T;
}

export const api = {
  auth: {
    register(payload: { name: string; email: string; password: string }) {
      return request<AuthResponse>('/auth/register', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
    },
    login(payload: { email: string; password: string }) {
      return request<AuthResponse>('/auth/login', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
    },
    logout() {
      return request<{ message: string }>('/auth/logout', {
        method: 'POST',
      });
    },
    me() {
      return request<AuthResponse>('/auth/me');
    },
    changePassword(payload: {
      currentPassword: string;
      newPassword: string;
      confirmPassword: string;
    }) {
      return request<{ message: string }>('/auth/change-password', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
    },
  },

  readings: {
    list(params: { date?: string; page?: number; limit?: number } = {}) {
      const search = new URLSearchParams();
      if (params.date) search.set('date', params.date);
      if (params.page) search.set('page', String(params.page));
      if (params.limit) search.set('limit', String(params.limit));
      const query = search.toString();
      return request<ReadingsListResponse>(`/readings${query ? `?${query}` : ''}`);
    },
    getById(id: number) {
      return request<{ reading: Reading }>(`/readings/${id}`);
    },
    create(payload: {
      readingDate: string;
      timeSlot: TimeSlot;
      glucoseValue: number;
    }) {
      return request<{ reading: Reading }>('/readings', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
    },
    update(
      id: number,
      payload: Partial<{
        readingDate: string;
        timeSlot: TimeSlot;
        glucoseValue: number;
      }>
    ) {
      return request<{ reading: Reading }>(`/readings/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(payload),
      });
    },
    remove(id: number) {
      return request<void>(`/readings/${id}`, {
        method: 'DELETE',
      });
    },
  },

  reports: {
    daily(date: string) {
      return request<DailyReport>(
        `/reports/daily?date=${encodeURIComponent(date)}`
      );
    },
    monthToDate(date: string) {
      return request<RangeReport>(
        `/reports/month-to-date?date=${encodeURIComponent(date)}`
      );
    },
    monthly(date: string) {
      return request<RangeReport>(
        `/reports/monthly?date=${encodeURIComponent(date)}`
      );
    },
  },
};
