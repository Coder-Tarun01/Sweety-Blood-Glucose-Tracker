import { useEffect, useState, type FormEvent } from 'react';
import {
  CheckCircle2,
  Clock,
  Loader2,
  Moon,
  Sun,
  Sunrise,
  Utensils,
} from 'lucide-react';
import {
  MAX_READINGS_PER_DAY,
  TIME_SLOTS,
  VALIDATION_MESSAGES,
  duplicateSlotMessage,
  type TimeSlot,
} from '../constants/glucose';
import { ApiError } from '../lib/api';
import { isValidDateString } from '../lib/dates';
import { validateGlucoseValueInput } from '../lib/validation';
import type { Reading } from '../types/api';

interface ReadingFormProps {
  mode: 'create' | 'edit';
  today: string;
  initialDate: string;
  initialReading?: Reading | null;
  /** Existing readings on the currently selected date (used to show available vs recorded slots). */
  existingReadingsForDate?: Reading[];
  /** Callback when date changes inside the form so parent can fetch existing slots for that date. */
  onDateChange?: (date: string) => void;
  onSubmit: (payload: {
    readingDate: string;
    timeSlot: TimeSlot;
    glucoseValue: number;
  }) => Promise<void>;
  onCancel?: () => void;
  submitLabel?: string;
}

const SLOT_ICONS: Record<TimeSlot, typeof Sunrise> = {
  'Morning (fasting)': Sunrise,
  'After breakfast': Utensils,
  'After lunch': Sun,
  'After dinner': Moon,
};

export function ReadingForm({
  mode,
  today,
  initialDate,
  initialReading,
  existingReadingsForDate = [],
  onDateChange,
  onSubmit,
  onCancel,
  submitLabel,
}: ReadingFormProps) {
  const [readingDate, setReadingDate] = useState(
    initialReading?.readingDate ?? initialDate
  );
  const [timeSlot, setTimeSlot] = useState<TimeSlot>(
    initialReading?.timeSlot ?? TIME_SLOTS[0]
  );
  const [glucoseValue, setGlucoseValue] = useState(
    initialReading ? String(initialReading.glucoseValue) : ''
  );
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Exclude self when editing so a reading never collides with itself.
  const otherReadings = existingReadingsForDate.filter((r) =>
    mode === 'edit' && initialReading ? r.id !== initialReading.id : true
  );
  const recordedSlots = new Set<TimeSlot>(otherReadings.map((r) => r.timeSlot));
  const isDayFull =
    mode === 'create' && otherReadings.length >= MAX_READINGS_PER_DAY;

  // Auto-select the first available slot in create mode when the current slot is taken.
  useEffect(() => {
    if (mode !== 'create') return;
    if (recordedSlots.has(timeSlot)) {
      const firstOpen = TIME_SLOTS.find((slot) => !recordedSlots.has(slot));
      if (firstOpen) setTimeSlot(firstOpen);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [existingReadingsForDate, mode]);

  const handleDateChange = (nextDate: string) => {
    setReadingDate(nextDate);
    setFieldErrors((prev) => ({ ...prev, readingDate: '' }));
    setFormError(null);
    onDateChange?.(nextDate);
  };

  const handleSlotChange = (slot: TimeSlot) => {
    setTimeSlot(slot);
    setFieldErrors((prev) => ({ ...prev, timeSlot: '' }));
    setFormError(null);
  };

  const handleValueChange = (val: string) => {
    setGlucoseValue(val);
    if (fieldErrors.glucoseValue) {
      setFieldErrors((prev) => ({ ...prev, glucoseValue: '' }));
    }
    if (formError) setFormError(null);
  };

  const validate = (): boolean => {
    const errors: Record<string, string> = {};

    if (!isValidDateString(readingDate)) {
      errors.readingDate = VALIDATION_MESSAGES.invalidDate;
    } else if (readingDate > today) {
      errors.readingDate = VALIDATION_MESSAGES.futureDate;
    }

    if (!TIME_SLOTS.includes(timeSlot)) {
      errors.timeSlot = VALIDATION_MESSAGES.invalidSlot;
    }

    const valueError = validateGlucoseValueInput(glucoseValue);
    if (valueError) {
      errors.glucoseValue = valueError;
    }

    if (!errors.readingDate && !errors.timeSlot) {
      if (mode === 'create' && otherReadings.length >= MAX_READINGS_PER_DAY) {
        errors.readingDate = VALIDATION_MESSAGES.maxDailyReadings;
      } else if (recordedSlots.has(timeSlot)) {
        errors.timeSlot = duplicateSlotMessage(timeSlot);
      }
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!validate()) return;

    setIsSubmitting(true);
    try {
      await onSubmit({
        readingDate,
        timeSlot,
        glucoseValue: Number(glucoseValue.trim()),
      });
      if (mode === 'create') {
        setGlucoseValue('');
        setFieldErrors({});
      }
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.fieldErrors && Object.keys(err.fieldErrors).length > 0) {
          setFieldErrors(err.fieldErrors);
        } else {
          setFormError(err.message);
        }
      } else {
        setFormError('Unable to save reading. Please try again.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-5">
      {formError && (
        <div
          role="alert"
          className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700"
        >
          {formError}
        </div>
      )}

      {isDayFull && !fieldErrors.readingDate && (
        <div
          role="status"
          className="rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-sm text-amber-800"
        >
          All 4 daily slots are already recorded for this date. Edit or delete an
          existing reading to make changes.
        </div>
      )}

      <div>
        <label
          htmlFor="reading-date"
          className="block text-sm font-medium text-slate-700"
        >
          Reading date
        </label>
        <input
          id="reading-date"
          name="readingDate"
          type="date"
          max={today}
          value={readingDate}
          onChange={(e) => handleDateChange(e.target.value)}
          aria-invalid={Boolean(fieldErrors.readingDate)}
          aria-describedby={fieldErrors.readingDate ? 'reading-date-error' : undefined}
          className={`mt-1.5 block w-full rounded-lg border bg-white px-3.5 py-2.5 text-sm text-slate-900 shadow-sm transition-colors ${
            fieldErrors.readingDate
              ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500'
              : 'border-slate-300 focus:border-teal-600 focus:ring-teal-600'
          }`}
        />
        {fieldErrors.readingDate && (
          <p
            id="reading-date-error"
            role="alert"
            className="mt-1.5 text-xs font-medium text-rose-600"
          >
            {fieldErrors.readingDate}
          </p>
        )}
      </div>

      <fieldset>
        <legend className="flex items-center gap-1.5 text-sm font-medium text-slate-700">
          <Clock className="h-4 w-4 text-slate-400" aria-hidden="true" />
          Time slot
        </legend>
        <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
          {TIME_SLOTS.map((slot) => {
            const Icon = SLOT_ICONS[slot];
            const isRecorded = recordedSlots.has(slot);
            const isSelected = timeSlot === slot;
            return (
              <button
                key={slot}
                type="button"
                onClick={() => handleSlotChange(slot)}
                aria-pressed={isSelected}
                className={`flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-left text-sm transition-all ${
                  isSelected
                    ? 'border-teal-600 bg-teal-50 text-teal-900 ring-1 ring-teal-600'
                    : isRecorded
                      ? 'border-slate-200 bg-slate-50 text-slate-500 hover:border-slate-300'
                      : 'border-slate-200 bg-white text-slate-700 hover:border-teal-300 hover:bg-teal-50/40'
                }`}
              >
                <span className="flex items-center gap-2.5 font-medium">
                  <Icon
                    className={`h-4 w-4 ${
                      isSelected ? 'text-teal-700' : 'text-slate-400'
                    }`}
                    aria-hidden="true"
                  />
                  {slot}
                </span>
                {isRecorded ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-slate-200/80 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                    <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                    Recorded
                  </span>
                ) : (
                  <span className="text-[11px] font-medium text-teal-700">
                    Available
                  </span>
                )}
              </button>
            );
          })}
        </div>
        {fieldErrors.timeSlot && (
          <p
            role="alert"
            className="mt-1.5 text-xs font-medium text-rose-600"
          >
            {fieldErrors.timeSlot}
          </p>
        )}
      </fieldset>

      <div>
        <label
          htmlFor="glucose-value"
          className="block text-sm font-medium text-slate-700"
        >
          Glucose value (mg/dL)
        </label>
        <div className="relative mt-1.5">
          <input
            id="glucose-value"
            name="glucoseValue"
            type="text"
            inputMode="numeric"
            placeholder="e.g., 105"
            value={glucoseValue}
            onChange={(e) => handleValueChange(e.target.value)}
            aria-invalid={Boolean(fieldErrors.glucoseValue)}
            aria-describedby="glucose-value-hint glucose-value-error"
            className={`tabular-nums block w-full rounded-lg border bg-white px-3.5 py-2.5 pr-16 text-base font-medium text-slate-900 shadow-sm transition-colors placeholder:font-normal placeholder:text-slate-400 ${
              fieldErrors.glucoseValue
                ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500'
                : 'border-slate-300 focus:border-teal-600 focus:ring-teal-600'
            }`}
          />
          <span className="pointer-events-none absolute inset-y-0 right-3.5 flex items-center text-xs font-medium text-slate-500">
            mg/dL
          </span>
        </div>
        <p id="glucose-value-hint" className="mt-1 text-xs text-slate-500">
          Whole number from 40 to 600 mg/dL (application validation rule).
        </p>
        {fieldErrors.glucoseValue && (
          <p
            id="glucose-value-error"
            role="alert"
            className="mt-1 text-xs font-medium text-rose-600"
          >
            {fieldErrors.glucoseValue}
          </p>
        )}
      </div>

      <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            disabled={isSubmitting}
            className="rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-50"
          >
            Cancel
          </button>
        )}
        <button
          type="submit"
          disabled={isSubmitting}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-teal-800 disabled:opacity-60"
        >
          {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
          {submitLabel ?? (mode === 'edit' ? 'Save changes' : 'Save reading')}
        </button>
      </div>
    </form>
  );
}
