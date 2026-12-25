import { useCallback, useEffect, useState } from 'react';
import { Calendar, CalendarRange, Clock } from 'lucide-react';
import { GlucoseChart } from '../components/GlucoseChart';
import { SummaryCards } from '../components/SummaryCards';
import { useAuth } from '../context/AuthContext';
import { ApiError, api } from '../lib/api';
import { formatDateRange, formatDisplayDate, formatMonthYear } from '../lib/dates';
import type { DailyReport, RangeReport } from '../types/api';

type ReportTab = 'daily' | 'mtd' | 'monthly';

export function ReportsPage() {
  const { today } = useAuth();
  const [selectedDate, setSelectedDate] = useState(today);
  const [activeTab, setActiveTab] = useState<ReportTab>('daily');

  const [dailyReport, setDailyReport] = useState<DailyReport | null>(null);
  const [mtdReport, setMtdReport] = useState<RangeReport | null>(null);
  const [monthlyReport, setMonthlyReport] = useState<RangeReport | null>(null);

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setSelectedDate(today);
  }, [today]);

  const loadReports = useCallback(async (date: string) => {
    setIsLoading(true);
    setError(null);
    try {
      const [daily, mtd, monthly] = await Promise.all([
        api.reports.daily(date),
        api.reports.monthToDate(date),
        api.reports.monthly(date),
      ]);
      setDailyReport(daily);
      setMtdReport(mtd);
      setMonthlyReport(monthly);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'Unable to load reports.'
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadReports(selectedDate);
  }, [selectedDate, loadReports]);

  const currentReport =
    activeTab === 'daily'
      ? dailyReport
      : activeTab === 'mtd'
        ? mtdReport
        : monthlyReport;

  const tabs: Array<{ id: ReportTab; label: string; rangeLabel: string }> = [
    {
      id: 'daily',
      label: 'Daily',
      rangeLabel: dailyReport
        ? formatDisplayDate(dailyReport.selectedDate)
        : 'Selected date',
    },
    {
      id: 'mtd',
      label: 'Month-to-date',
      rangeLabel: mtdReport
        ? formatDateRange(mtdReport.startDate, mtdReport.endDate)
        : '1st through selected date',
    },
    {
      id: 'monthly',
      label: 'Previous Month',
      rangeLabel: monthlyReport
        ? formatDateRange(monthlyReport.startDate, monthlyReport.endDate)
        : 'Entire previous calendar month',
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Reports
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Compare daily, month-to-date, and full previous calendar month summaries.
          </p>
        </div>

        <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 shadow-sm">
          <Calendar className="h-4 w-4 text-slate-400" aria-hidden="true" />
          <label htmlFor="report-date" className="text-xs font-medium text-slate-600">
            Reference date:
          </label>
          <input
            id="report-date"
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="border-0 bg-transparent p-0 text-sm font-medium text-slate-800 focus:ring-0"
          />
        </div>
      </div>

      {/* Report tabs */}
      <div
        role="tablist"
        aria-label="Report period"
        className="grid grid-cols-1 gap-3 sm:grid-cols-3"
      >
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setActiveTab(tab.id)}
              className={`rounded-xl border p-4 text-left transition-all ${
                isActive
                  ? 'border-teal-600 bg-teal-50/70 ring-1 ring-teal-600'
                  : 'border-slate-200 bg-white hover:border-teal-300'
              }`}
            >
              <p
                className={`text-sm font-semibold ${
                  isActive ? 'text-teal-900' : 'text-slate-900'
                }`}
              >
                {tab.label}
              </p>
              <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-600">
                <CalendarRange className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
                {tab.rangeLabel}
              </p>
            </button>
          );
        })}
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
        >
          {error}
        </div>
      )}

      {currentReport && (
        <SummaryCards summary={currentReport.summary} isLoading={isLoading} />
      )}

      {/* Daily view */}
      {activeTab === 'daily' && dailyReport && (
        <section className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-card">
          <div className="mb-4">
            <h2 className="text-base font-semibold text-slate-900">
              Readings for {formatDisplayDate(dailyReport.selectedDate)}
            </h2>
            <p className="text-xs text-slate-500">
              Listed in chronological slot order.
            </p>
          </div>

          {dailyReport.summary.count === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-4 py-12 text-center">
              <Clock className="mx-auto h-8 w-8 text-slate-300" aria-hidden="true" />
              <p className="mt-2 text-sm font-medium text-slate-700">
                No readings logged for this date
              </p>
              <p className="mt-1 text-xs text-slate-500">
                When readings exist, each slot appears here with its recorded mg/dL value.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 rounded-xl border border-slate-100">
              {dailyReport.readings.map((reading) => (
                <div
                  key={reading.id}
                  className="flex items-center justify-between px-4 py-3.5"
                >
                  <div>
                    <p className="text-sm font-medium text-slate-900">
                      {reading.timeSlot}
                    </p>
                    <p className="text-xs text-slate-500">
                      {formatDisplayDate(reading.readingDate)}
                    </p>
                  </div>
                  <p className="tabular-nums text-lg font-semibold text-slate-900">
                    {reading.glucoseValue}{' '}
                    <span className="text-xs font-normal text-slate-500">
                      mg/dL
                    </span>
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Month-to-date view */}
      {activeTab === 'mtd' && mtdReport && (
        <div className="space-y-4">
          {mtdReport.summary.count === 0 && (
            <div className="rounded-xl border border-dashed border-slate-200 bg-white px-5 py-6 text-center text-sm text-slate-600 shadow-card">
              No readings found between{' '}
              <span className="font-medium text-slate-800">
                {formatDisplayDate(mtdReport.startDate)}
              </span>{' '}
              and{' '}
              <span className="font-medium text-slate-800">
                {formatDisplayDate(mtdReport.endDate)}
              </span>
              . Averages are hidden until at least one reading is recorded.
            </div>
          )}
          <GlucoseChart
            data={mtdReport.dailySeries}
            title="Month-to-date daily average"
            subtitle={formatDateRange(mtdReport.startDate, mtdReport.endDate)}
          />
        </div>
      )}

      {/* Previous month view */}
      {activeTab === 'monthly' && monthlyReport && (
        <div className="space-y-4">
          <div className="rounded-xl border border-sky-100 bg-sky-50/60 px-4 py-3 text-xs text-sky-900">
            Showing the <span className="font-semibold">entire previous calendar month</span>{' '}
            ({formatMonthYear(monthlyReport.startDate)}:{' '}
            {formatDateRange(monthlyReport.startDate, monthlyReport.endDate)}) relative to{' '}
            {formatDisplayDate(monthlyReport.selectedDate)}.
          </div>

          {monthlyReport.summary.count === 0 && (
            <div className="rounded-xl border border-dashed border-slate-200 bg-white px-5 py-6 text-center text-sm text-slate-600 shadow-card">
              No readings found for {formatMonthYear(monthlyReport.startDate)}.
            </div>
          )}

          <GlucoseChart
            data={monthlyReport.dailySeries}
            title={`${formatMonthYear(monthlyReport.startDate)} daily average`}
            subtitle={formatDateRange(monthlyReport.startDate, monthlyReport.endDate)}
          />
        </div>
      )}
    </div>
  );
}
