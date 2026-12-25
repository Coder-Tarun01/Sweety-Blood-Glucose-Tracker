import { Activity, ArrowDown, ArrowUp, Hash } from 'lucide-react';
import { formatAverage } from '../lib/dates';
import type { ReportSummary } from '../types/api';

interface SummaryCardsProps {
  summary: ReportSummary;
  isLoading?: boolean;
}

export function SummaryCards({ summary, isLoading = false }: SummaryCardsProps) {
  const hasData = summary.count > 0;

  const cards = [
    {
      label: 'Average',
      value: hasData ? formatAverage(summary.average) : '—',
      unit: hasData ? 'mg/dL' : 'No data',
      icon: Activity,
      accent: 'bg-teal-50 text-teal-700',
    },
    {
      label: 'Highest',
      value: hasData && summary.highest !== null ? String(summary.highest) : '—',
      unit: hasData ? 'mg/dL' : 'No data',
      icon: ArrowUp,
      accent: 'bg-amber-50 text-amber-700',
    },
    {
      label: 'Lowest',
      value: hasData && summary.lowest !== null ? String(summary.lowest) : '—',
      unit: hasData ? 'mg/dL' : 'No data',
      icon: ArrowDown,
      accent: 'bg-sky-50 text-sky-700',
    },
    {
      label: 'Readings',
      value: String(summary.count),
      unit: summary.count === 1 ? 'entry' : 'entries',
      icon: Hash,
      accent: 'bg-slate-100 text-slate-700',
    },
  ];

  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <div
            key={card.label}
            className="rounded-xl border border-slate-200/80 bg-white p-4 shadow-card sm:p-5"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium uppercase tracking-wide text-slate-500">
                {card.label}
              </span>
              <span className={`inline-flex h-8 w-8 items-center justify-center rounded-lg ${card.accent}`}>
                <Icon className="h-4 w-4" aria-hidden="true" />
              </span>
            </div>
            <div className="mt-3 flex items-baseline gap-1.5">
              {isLoading ? (
                <div className="h-8 w-20 animate-pulse rounded bg-slate-200" />
              ) : (
                <>
                  <span className="tabular-nums text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
                    {card.value}
                  </span>
                  <span className="text-xs font-medium text-slate-500">
                    {card.unit}
                  </span>
                </>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
