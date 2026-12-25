import { Info } from 'lucide-react';

export function DisclaimerBanner() {
  return (
    <div
      role="note"
      aria-label="Medical disclaimer"
      className="flex items-start justify-center gap-2 border-t border-slate-200/80 pt-4 text-xs text-slate-500 sm:items-center"
    >
      <Info
        className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400 sm:mt-0"
        aria-hidden="true"
      />
      <p className="leading-relaxed">
        Disclaimer: Sweety is designed for blood glucose tracking only. It does
        not provide medical diagnosis or treatment advice.
      </p>
    </div>
  );
}
