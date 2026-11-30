import { ArrowLeft } from 'lucide-react';
import { NAV_STEPS } from '../data/practiceOptions';
import type { ScreenId } from '../types/practice';

interface StepBreadcrumbProps {
  currentScreen: ScreenId;
  backTarget: ScreenId;
  backLabel: string;
  onNavigate: (screen: ScreenId) => void;
}

export function StepBreadcrumb({
  currentScreen,
  backTarget,
  backLabel,
  onNavigate,
}: StepBreadcrumbProps) {
  const flowSteps = NAV_STEPS.filter((step) => step.id !== 'welcome');
  const currentIndex = flowSteps.findIndex((step) => step.id === currentScreen);

  return (
    <div className="mb-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-5 border-b border-slate-200">
      <button
        type="button"
        onClick={() => onNavigate(backTarget)}
        className="inline-flex items-center gap-2 self-start min-h-[44px] pr-3 text-sm font-medium text-slate-600 hover:text-slate-900 transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 rounded-lg"
      >
        <ArrowLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
        <span>{backLabel}</span>
      </button>

      <nav aria-label="Practice setup steps" className="flex items-center gap-2 overflow-x-auto">
        {flowSteps.map((step, index) => {
          const isCurrent = step.id === currentScreen;
          const isCompleted = currentIndex > index;

          return (
            <div key={step.id} className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => onNavigate(step.id)}
                aria-current={isCurrent ? 'step' : undefined}
                className={`min-h-[40px] px-3 py-1.5 rounded-lg text-xs sm:text-sm font-medium whitespace-nowrap shrink-0 transition-colors duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 ${
                  isCurrent
                    ? 'bg-teal-50 text-teal-800 border border-teal-200'
                    : isCompleted
                      ? 'text-slate-700 hover:bg-slate-100'
                      : 'text-slate-500 hover:text-slate-800 hover:bg-slate-100'
                }`}
              >
                <span className="tabular-nums mr-1.5">{index + 1}.</span>
                {step.label}
              </button>
              {index < flowSteps.length - 1 && (
                <span className="text-slate-300 select-none" aria-hidden="true">
                  /
                </span>
              )}
            </div>
          );
        })}
      </nav>
    </div>
  );
}
