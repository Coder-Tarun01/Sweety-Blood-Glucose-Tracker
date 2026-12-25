import { Info } from 'lucide-react';

export function DisclaimerBanner({ compact = false }: { compact?: boolean }) {
  return (
    <div
      role="note"
      className={`flex items-start gap-2.5 rounded-lg border border-sky-200 bg-sky-50/80 text-sky-900 ${
        compact ? 'px-3 py-2 text-xs' : 'px-4 py-3 text-sm'
      }`}
    >
      <Info
        className={`shrink-0 text-sky-700 ${compact ? 'mt-0.5 h-3.5 w-3.5' : 'mt-0.5 h-4 w-4'}`}
        aria-hidden="true"
      />
      <p className="leading-relaxed">
        <span className="font-semibold">Demonstration tracker only:</span>{' '}
        Sweety is a portfolio/assessment project and does not provide medical
        diagnoses or treatment advice. Validation limits (40–600 mg/dL) are
        application rules, not clinical thresholds.
      </p>
    </div>
  );
}
