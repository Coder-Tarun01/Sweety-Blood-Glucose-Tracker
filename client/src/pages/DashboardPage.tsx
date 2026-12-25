import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  Circle,
  ClipboardPlus,
  Plus,
} from 'lucide-react';
import { Modal } from '../components/Modal';
import { ReadingForm } from '../components/ReadingForm';
import { SummaryCards } from '../components/SummaryCards';
import { TIME_SLOTS, type TimeSlot } from '../constants/glucose';
import { useAuth } from '../context/AuthContext';
import { ApiError, api } from '../lib/api';
import { formatDisplayDate } from '../lib/dates';
import type { DailyReport, Reading } from '../types/api';

const EMPTY_SUMMARY = { highest: null, lowest: null, average: null, count: 0 };

export function DashboardPage() {
  const { user, today } = useAuth();
  const [selectedDate, setSelectedDate] = useState<string>(today);
  const [dailyReport, setDailyReport] = useState<DailyReport | null>(null);
  const [recentReadings, setRecentReadings] = useState<Reading[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const [isAddOpen, setIsAddOpen] = useState(false);
  const [modalDate, setModalDate] = useState<string>(today);
  const [modalDateReadings, setModalDateReadings] = useState<Reading[]>([]);

  useEffect(() => {
    setSelectedDate(today);
  }, [today]);

  const loadDashboard = useCallback(async (date: string) => {
    setIsLoading(true);
    setError(null);
    try {
      const [reportRes, recentRes] = await Promise.all([
        api.reports.daily(date),
        api.readings.list({ page: 1, limit: 6 }),
      ]);
      setDailyReport(reportRes);
      setRecentReadings(recentRes.data);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'Unable to load dashboard data.'
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadDashboard(selectedDate);
  }, [selectedDate, loadDashboard]);

  const fetchModalDateReadings = useCallback(async (date: string) => {
    try {
      const res = await api.readings.list({ date, page: 1, limit: 10 });
      setModalDateReadings(res.data);
    } catch {
      setModalDateReadings([]);
    }
  }, []);

  const openAddModal = () => {
    setModalDate(selectedDate);
    void fetchModalDateReadings(selectedDate);
    setIsAddOpen(true);
  };

  const handleCreateReading = async (payload: {
    readingDate: string;
    timeSlot: TimeSlot;
    glucoseValue: number;
  }) => {
    await api.readings.create(payload);
    setIsAddOpen(false);
    setSuccessMessage(`Saved ${payload.timeSlot} reading (${payload.glucoseValue} mg/dL).`);
    setTimeout(() => setSuccessMessage(null), 4000);
    setSelectedDate(payload.readingDate);
    await loadDashboard(payload.readingDate);
  };

  const readingsBySlot = new Map<TimeSlot, Reading>();
  for (const r of dailyReport?.readings ?? []) {
    readingsBySlot.set(r.timeSlot, r);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Good to see you, {user?.name.split(' ')[0]}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Daily overview for{' '}
            <span className="font-medium text-slate-800">
              {formatDisplayDate(selectedDate)}
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 shadow-sm">
            <Calendar className="h-4 w-4 text-slate-400" aria-hidden="true" />
            <label htmlFor="dashboard-date" className="sr-only">
              Select date
            </label>
            <input
              id="dashboard-date"
              type="date"
              value={selectedDate}
              max={today}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="border-0 bg-transparent p-0 text-sm font-medium text-slate-800 focus:ring-0"
            />
          </div>

          <button
            type="button"
            onClick={openAddModal}
            className="inline-flex items-center gap-2 rounded-lg bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-teal-800"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add reading
          </button>
        </div>
      </div>

      {successMessage && (
        <div
          role="status"
          className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800"
        >
          {successMessage}
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
        >
          {error}
        </div>
      )}

      <SummaryCards
        summary={dailyReport?.summary ?? EMPTY_SUMMARY}
        isLoading={isLoading}
      />

      {/* Daily 4-slot checklist */}
      <section className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-card">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Daily reading slots
            </h2>
            <p className="text-xs text-slate-500">
              {dailyReport?.summary.count ?? 0} of 4 slots logged for{' '}
              {formatDisplayDate(selectedDate)}
            </p>
          </div>
          <Link
            to="/reports"
            className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 hover:text-teal-800"
          >
            View full reports
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {TIME_SLOTS.map((slot) => {
            const entry = readingsBySlot.get(slot);
            return (
              <div
                key={slot}
                className={`rounded-xl border p-4 transition-colors ${
                  entry
                    ? 'border-teal-200 bg-teal-50/40'
                    : 'border-dashed border-slate-200 bg-slate-50/50'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-slate-600">
                    {slot}
                  </span>
                  {entry ? (
                    <CheckCircle2
                      className="h-4 w-4 text-teal-600"
                      aria-hidden="true"
                    />
                  ) : (
                    <Circle
                      className="h-4 w-4 text-slate-300"
                      aria-hidden="true"
                    />
                  )}
                </div>
                {entry ? (
                  <p className="mt-2.5 tabular-nums text-2xl font-bold text-slate-900">
                    {entry.glucoseValue}{' '}
                    <span className="text-xs font-medium text-slate-500">
                      mg/dL
                    </span>
                  </p>
                ) : (
                  <button
                    type="button"
                    onClick={openAddModal}
                    className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-teal-700 hover:text-teal-800"
                  >
                    <ClipboardPlus className="h-3.5 w-3.5" aria-hidden="true" />
                    Log reading
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Recent readings */}
      <section className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-card">
        <div className="mb-4 flex items-center justify-between gap-2">
          <h2 className="text-base font-semibold text-slate-900">
            Recent readings
          </h2>
          <Link
            to="/readings"
            className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 hover:text-teal-800"
          >
            Manage all
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>

        {isLoading ? (
          <div className="space-y-2.5">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="h-12 animate-pulse rounded-lg bg-slate-100"
              />
            ))}
          </div>
        ) : recentReadings.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-4 py-10 text-center">
            <p className="text-sm font-medium text-slate-700">
              No readings recorded yet
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Log your first blood glucose reading to populate your dashboard.
            </p>
            <button
              type="button"
              onClick={openAddModal}
              className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Add first reading
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-xs font-medium uppercase tracking-wide text-slate-500">
                  <th className="pb-2.5 pr-4">Date</th>
                  <th className="pb-2.5 pr-4">Time slot</th>
                  <th className="pb-2.5 text-right">Value</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {recentReadings.map((reading) => (
                  <tr key={reading.id} className="hover:bg-slate-50/70">
                    <td className="whitespace-nowrap py-3 pr-4 font-medium text-slate-800">
                      {formatDisplayDate(reading.readingDate)}
                    </td>
                    <td className="py-3 pr-4 text-slate-600">
                      {reading.timeSlot}
                    </td>
                    <td className="whitespace-nowrap py-3 text-right tabular-nums font-semibold text-slate-900">
                      {reading.glucoseValue}{' '}
                      <span className="text-xs font-normal text-slate-500">
                        mg/dL
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <Modal
        isOpen={isAddOpen}
        title="Add glucose reading"
        subtitle={`Up to 4 readings per day. Currently viewing ${formatDisplayDate(modalDate)}.`}
        onClose={() => setIsAddOpen(false)}
      >
        <ReadingForm
          mode="create"
          today={today}
          initialDate={modalDate}
          existingReadingsForDate={modalDateReadings}
          onDateChange={(next) => {
            setModalDate(next);
            void fetchModalDateReadings(next);
          }}
          onSubmit={handleCreateReading}
          onCancel={() => setIsAddOpen(false)}
        />
      </Modal>
    </div>
  );
}
