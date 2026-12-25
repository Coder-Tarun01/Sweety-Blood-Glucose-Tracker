import { useCallback, useEffect, useState } from 'react';
import {
  Calendar,
  ChevronLeft,
  ChevronRight,
  Pencil,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { ConfirmModal } from '../components/ConfirmModal';
import { Modal } from '../components/Modal';
import { ReadingForm } from '../components/ReadingForm';
import type { TimeSlot } from '../constants/glucose';
import { useAuth } from '../context/AuthContext';
import { ApiError, api } from '../lib/api';
import { formatDisplayDate } from '../lib/dates';
import type { PaginationMeta, Reading } from '../types/api';

const PAGE_LIMIT = 12;

export function ReadingsPage() {
  const { today } = useAuth();
  const [dateFilter, setDateFilter] = useState<string>('');
  const [page, setPage] = useState(1);
  const [readings, setReadings] = useState<Reading[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta>({
    page: 1,
    limit: PAGE_LIMIT,
    total: 0,
    totalPages: 0,
    hasNext: false,
    hasPrev: false,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const [modalMode, setModalMode] = useState<'create' | 'edit' | null>(null);
  const [editingReading, setEditingReading] = useState<Reading | null>(null);
  const [formDate, setFormDate] = useState<string>(today);
  const [formDateReadings, setFormDateReadings] = useState<Reading[]>([]);

  const [deleteTarget, setDeleteTarget] = useState<Reading | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const showSuccess = (message: string) => {
    setFeedback(message);
    setTimeout(() => setFeedback(null), 4000);
  };

  const loadReadings = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await api.readings.list({
        date: dateFilter || undefined,
        page,
        limit: PAGE_LIMIT,
      });
      setReadings(res.data);
      setPagination(res.pagination);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'Unable to load readings.'
      );
    } finally {
      setIsLoading(false);
    }
  }, [dateFilter, page]);

  useEffect(() => {
    void loadReadings();
  }, [loadReadings]);

  const fetchReadingsForDate = useCallback(async (date: string) => {
    try {
      const res = await api.readings.list({ date, page: 1, limit: 10 });
      setFormDateReadings(res.data);
    } catch {
      setFormDateReadings([]);
    }
  }, []);

  const openCreateModal = () => {
    const defaultDate = dateFilter || today;
    setEditingReading(null);
    setFormDate(defaultDate);
    void fetchReadingsForDate(defaultDate);
    setModalMode('create');
  };

  const openEditModal = (reading: Reading) => {
    setEditingReading(reading);
    setFormDate(reading.readingDate);
    void fetchReadingsForDate(reading.readingDate);
    setModalMode('edit');
  };

  const handleSave = async (payload: {
    readingDate: string;
    timeSlot: TimeSlot;
    glucoseValue: number;
  }) => {
    if (modalMode === 'edit' && editingReading) {
      await api.readings.update(editingReading.id, payload);
      showSuccess('Reading updated successfully.');
    } else {
      await api.readings.create(payload);
      showSuccess('Reading added successfully.');
    }
    setModalMode(null);
    setEditingReading(null);
    await loadReadings();
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    try {
      await api.readings.remove(deleteTarget.id);
      setDeleteTarget(null);
      showSuccess('Reading deleted.');
      // Step back a page if we just removed the last row on a page > 1
      if (readings.length === 1 && page > 1) {
        setPage((p) => p - 1);
      } else {
        await loadReadings();
      }
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'Unable to delete reading.'
      );
      setDeleteTarget(null);
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Readings
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Add, review, update, or delete your blood glucose entries.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-teal-800"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add reading
        </button>
      </div>

      {/* Filter bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200/80 bg-white px-4 py-3 shadow-card">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5">
            <Calendar className="h-4 w-4 text-slate-400" aria-hidden="true" />
            <label htmlFor="filter-date" className="text-xs font-medium text-slate-600">
              Filter by date:
            </label>
            <input
              id="filter-date"
              type="date"
              max={today}
              value={dateFilter}
              onChange={(e) => {
                setDateFilter(e.target.value);
                setPage(1);
              }}
              className="border-0 bg-transparent p-0 text-sm font-medium text-slate-800 focus:ring-0"
            />
          </div>

          {dateFilter && (
            <button
              type="button"
              onClick={() => {
                setDateFilter('');
                setPage(1);
              }}
              className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
              Clear filter
            </button>
          )}
        </div>

        <p className="text-xs font-medium text-slate-500">
          {pagination.total} {pagination.total === 1 ? 'reading' : 'readings'} total
        </p>
      </div>

      {feedback && (
        <div
          role="status"
          className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800"
        >
          {feedback}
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

      {/* Readings table */}
      <div className="overflow-hidden rounded-xl border border-slate-200/80 bg-white shadow-card">
        {isLoading ? (
          <div className="space-y-3 p-6">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="h-12 animate-pulse rounded-lg bg-slate-100" />
            ))}
          </div>
        ) : readings.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <p className="text-sm font-semibold text-slate-800">
              {dateFilter
                ? `No readings found for ${formatDisplayDate(dateFilter)}`
                : 'No readings recorded yet'}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {dateFilter
                ? 'Try clearing the date filter or add a new reading for this date.'
                : 'Start tracking by adding your first blood glucose reading.'}
            </p>
            <button
              type="button"
              onClick={openCreateModal}
              className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Add reading
            </button>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50/80">
                  <tr className="border-b border-slate-200/80 text-xs font-semibold uppercase tracking-wide text-slate-500">
                    <th className="px-5 py-3">Date</th>
                    <th className="px-5 py-3">Time slot</th>
                    <th className="px-5 py-3 text-right">Glucose</th>
                    <th className="px-5 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {readings.map((reading) => (
                    <tr key={reading.id} className="transition-colors hover:bg-slate-50/70">
                      <td className="whitespace-nowrap px-5 py-3.5 font-medium text-slate-800">
                        {formatDisplayDate(reading.readingDate)}
                      </td>
                      <td className="whitespace-nowrap px-5 py-3.5 text-slate-600">
                        {reading.timeSlot}
                      </td>
                      <td className="whitespace-nowrap px-5 py-3.5 text-right tabular-nums font-semibold text-slate-900">
                        {reading.glucoseValue}{' '}
                        <span className="text-xs font-normal text-slate-500">
                          mg/dL
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-5 py-3.5 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEditModal(reading)}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:border-teal-300 hover:bg-teal-50 hover:text-teal-800"
                            aria-label={`Edit ${reading.timeSlot} reading on ${reading.readingDate}`}
                          >
                            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(reading)}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700"
                            aria-label={`Delete ${reading.timeSlot} reading on ${reading.readingDate}`}
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {pagination.totalPages > 1 && (
              <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50/50 px-5 py-3">
                <p className="text-xs text-slate-600">
                  Page <span className="font-semibold">{pagination.page}</span> of{' '}
                  <span className="font-semibold">{pagination.totalPages}</span>
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={!pagination.hasPrev}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                    Previous
                  </button>
                  <button
                    type="button"
                    disabled={!pagination.hasNext}
                    onClick={() => setPage((p) => p + 1)}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    Next
                    <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Add / Edit modal */}
      <Modal
        isOpen={modalMode !== null}
        title={modalMode === 'edit' ? 'Edit glucose reading' : 'Add glucose reading'}
        subtitle={
          modalMode === 'edit'
            ? 'Updating a reading excludes itself from duplicate slot detection.'
            : 'Choose a date, an available slot, and a whole-number reading (40–600 mg/dL).'
        }
        onClose={() => {
          setModalMode(null);
          setEditingReading(null);
        }}
      >
        <ReadingForm
          mode={modalMode ?? 'create'}
          today={today}
          initialDate={formDate}
          initialReading={editingReading}
          existingReadingsForDate={formDateReadings}
          onDateChange={(nextDate) => {
            setFormDate(nextDate);
            void fetchReadingsForDate(nextDate);
          }}
          onSubmit={handleSave}
          onCancel={() => {
            setModalMode(null);
            setEditingReading(null);
          }}
        />
      </Modal>

      {/* Delete confirmation */}
      <ConfirmModal
        isOpen={deleteTarget !== null}
        title="Delete reading?"
        description={
          deleteTarget
            ? `This will permanently remove your ${deleteTarget.timeSlot} reading (${deleteTarget.glucoseValue} mg/dL) from ${formatDisplayDate(deleteTarget.readingDate)}.`
            : ''
        }
        confirmLabel="Delete reading"
        isLoading={isDeleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
