import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ReadingForm } from '../components/ReadingForm';
import type { Reading } from '../types/api';

function makeReading(overrides: Partial<Reading> = {}): Reading {
  return {
    id: 1,
    readingDate: '2026-10-15',
    timeSlot: 'After lunch',
    glucoseValue: 135,
    createdAt: '2026-10-15T12:00:00.000Z',
    updatedAt: '2026-10-15T12:00:00.000Z',
    ...overrides,
  };
}

describe('ReadingForm', () => {
  it('shows exact required error when submitting without a glucose value', async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    const user = userEvent.setup();

    render(
      <ReadingForm
        mode="create"
        today="2026-10-15"
        initialDate="2026-10-15"
        onSubmit={onSubmit}
      />
    );

    await user.click(screen.getByRole('button', { name: /save reading/i }));

    expect(
      await screen.findByText('Please enter a glucose value.')
    ).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('rejects out-of-range and decimal glucose values with the exact message', async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    const user = userEvent.setup();

    render(
      <ReadingForm
        mode="create"
        today="2026-10-15"
        initialDate="2026-10-15"
        onSubmit={onSubmit}
      />
    );

    const input = screen.getByLabelText(/glucose value/i);
    const submitBtn = screen.getByRole('button', { name: /save reading/i });

    for (const invalid of ['39', '601', '120.5', 'abc']) {
      await user.clear(input);
      await user.type(input, invalid);
      await user.click(submitBtn);
      expect(
        await screen.findByText(
          'Value must be a whole number between 40 and 600 mg/dL.'
        )
      ).toBeInTheDocument();
    }

    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('accepts boundary values 40 and 600', async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    const user = userEvent.setup();

    render(
      <ReadingForm
        mode="create"
        today="2026-10-15"
        initialDate="2026-10-15"
        onSubmit={onSubmit}
      />
    );

    const input = screen.getByLabelText(/glucose value/i);
    const submitBtn = screen.getByRole('button', { name: /save reading/i });

    await user.type(input, '40');
    await user.click(submitBtn);
    expect(onSubmit).toHaveBeenLastCalledWith({
      readingDate: '2026-10-15',
      timeSlot: 'Morning (fasting)',
      glucoseValue: 40,
    });

    await user.clear(input);
    await user.type(input, '600');
    await user.click(submitBtn);
    expect(onSubmit).toHaveBeenLastCalledWith({
      readingDate: '2026-10-15',
      timeSlot: 'Morning (fasting)',
      glucoseValue: 600,
    });
  });

  it('rejects future dates with exact message', async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    const user = userEvent.setup();

    render(
      <ReadingForm
        mode="create"
        today="2026-10-15"
        initialDate="2026-10-15"
        onSubmit={onSubmit}
      />
    );

    const dateInput = screen.getByLabelText(/reading date/i);
    await user.clear(dateInput);
    await user.type(dateInput, '2026-10-16');
    await user.type(screen.getByLabelText(/glucose value/i), '110');
    await user.click(screen.getByRole('button', { name: /save reading/i }));

    expect(
      await screen.findByText('Date cannot be in the future.')
    ).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('shows exact duplicate slot message when choosing an already-recorded slot', async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    const user = userEvent.setup();

    render(
      <ReadingForm
        mode="create"
        today="2026-10-15"
        initialDate="2026-10-15"
        existingReadingsForDate={[makeReading({ id: 1, timeSlot: 'After lunch' })]}
        onSubmit={onSubmit}
      />
    );

    await user.click(screen.getByRole('button', { name: /after lunch/i }));
    await user.type(screen.getByLabelText(/glucose value/i), '125');
    await user.click(screen.getByRole('button', { name: /save reading/i }));

    expect(
      await screen.findByText(
        'You already have an After lunch reading for this date.'
      )
    ).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('shows max daily limit message when 4 readings already exist for the date', async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    const user = userEvent.setup();

    render(
      <ReadingForm
        mode="create"
        today="2026-10-15"
        initialDate="2026-10-15"
        existingReadingsForDate={[
          makeReading({ id: 1, timeSlot: 'Morning (fasting)' }),
          makeReading({ id: 2, timeSlot: 'After breakfast' }),
          makeReading({ id: 3, timeSlot: 'After lunch' }),
          makeReading({ id: 4, timeSlot: 'After dinner' }),
        ]}
        onSubmit={onSubmit}
      />
    );

    await user.type(screen.getByLabelText(/glucose value/i), '110');
    await user.click(screen.getByRole('button', { name: /save reading/i }));

    expect(
      await screen.findByText('You can add only 4 readings per day.')
    ).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('excludes itself from duplicate detection in edit mode', async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    const user = userEvent.setup();
    const current = makeReading({ id: 10, timeSlot: 'After lunch', glucoseValue: 130 });

    render(
      <ReadingForm
        mode="edit"
        today="2026-10-15"
        initialDate="2026-10-15"
        initialReading={current}
        existingReadingsForDate={[current]}
        onSubmit={onSubmit}
      />
    );

    const input = screen.getByLabelText(/glucose value/i);
    await user.clear(input);
    await user.type(input, '142');
    await user.click(screen.getByRole('button', { name: /save changes/i }));

    expect(onSubmit).toHaveBeenCalledWith({
      readingDate: '2026-10-15',
      timeSlot: 'After lunch',
      glucoseValue: 142,
    });
  });
});
