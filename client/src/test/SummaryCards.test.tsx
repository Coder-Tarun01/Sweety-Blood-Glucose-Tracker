import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { SummaryCards } from '../components/SummaryCards';

describe('SummaryCards', () => {
  it('shows placeholder dashes instead of misleading zero average when empty', () => {
    render(
      <SummaryCards
        summary={{ highest: null, lowest: null, average: null, count: 0 }}
      />
    );

    expect(screen.getByText('0')).toBeInTheDocument();
    expect(screen.getAllByText('—')).toHaveLength(3);
    expect(screen.getAllByText('No data')).toHaveLength(3);
  });

  it('displays average rounded to exactly one decimal place', () => {
    render(
      <SummaryCards
        summary={{ highest: 145, lowest: 92, average: 112, count: 4 }}
      />
    );

    expect(screen.getByText('112.0')).toBeInTheDocument();
    expect(screen.getByText('145')).toBeInTheDocument();
    expect(screen.getByText('92')).toBeInTheDocument();
    expect(screen.getByText('4')).toBeInTheDocument();
  });
});
