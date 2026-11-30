import { Check } from 'lucide-react';
import type { ReactNode } from 'react';

interface SelectionCardProps {
  title: string;
  secondaryTitle?: string;
  metaText: string;
  description: string;
  selected: boolean;
  onSelect: () => void;
  icon?: ReactNode;
}

export function SelectionCard({
  title,
  secondaryTitle,
  metaText,
  description,
  selected,
  onSelect,
  icon,
}: SelectionCardProps) {
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={selected}
      className={`group w-full text-left p-6 rounded-2xl border transition-all duration-150 ease-out cursor-pointer flex flex-col justify-between gap-5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 ${
        selected
          ? 'bg-teal-50/60 border-teal-700 shadow-sm'
          : 'bg-white border-slate-200 hover:border-slate-300 hover:bg-slate-50/60'
      }`}
    >
      <div className="space-y-3">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            {icon && (
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition-colors duration-150 ${
                  selected
                    ? 'bg-teal-700 text-white'
                    : 'bg-slate-100 text-slate-700 group-hover:bg-slate-200/80'
                }`}
                aria-hidden="true"
              >
                {icon}
              </div>
            )}
            <div className="min-w-0">
              <h3 className="font-display text-lg font-semibold text-slate-900 leading-snug">
                {title}
              </h3>
              {secondaryTitle && (
                <p className="text-sm font-medium text-teal-800 mt-0.5">
                  {secondaryTitle}
                </p>
              )}
            </div>
          </div>

          <span
            className={`inline-flex items-center gap-1.5 text-xs font-medium shrink-0 pt-1 ${
              selected ? 'text-teal-800' : 'text-slate-400'
            }`}
          >
            <span
              className={`w-5 h-5 rounded-full flex items-center justify-center border transition-colors duration-150 ${
                selected
                  ? 'bg-teal-700 border-teal-700 text-white'
                  : 'border-slate-300 bg-white'
              }`}
              aria-hidden="true"
            >
              {selected && <Check className="w-3 h-3" strokeWidth={2.5} />}
            </span>
            <span>{selected ? 'Selected' : 'Select'}</span>
          </span>
        </div>

        <p className="text-xs font-medium text-slate-500">{metaText}</p>
        <p className="text-sm text-slate-600 leading-relaxed">{description}</p>
      </div>
    </button>
  );
}
