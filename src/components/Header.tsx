import { NAV_STEPS } from '../data/practiceOptions';
import type { ScreenId } from '../types/practice';

interface HeaderProps {
  currentScreen: ScreenId;
  onNavigate: (screen: ScreenId) => void;
}

export function Header({ currentScreen, onNavigate }: HeaderProps) {
  const getPrimaryAction = (): { label: string; target: ScreenId } => {
    if (currentScreen === 'welcome') {
      return { label: 'Get Started', target: 'language' };
    }
    if (currentScreen === 'practice') {
      return { label: 'Change Setup', target: 'language' };
    }
    return { label: 'Practice Room', target: 'practice' };
  };

  const primaryAction = getPrimaryAction();

  return (
    <header className="sticky top-0 z-30 h-16 bg-white/95 backdrop-blur-md border-b border-slate-200">
      <div className="max-w-6xl mx-auto h-full px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-8">
        <button
          type="button"
          onClick={() => onNavigate('welcome')}
          className="font-display text-xl font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-teal-700 rounded-md"
        >
          VaaniLift
        </button>

        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-6"
        >
          {NAV_STEPS.map((step) => {
            const isActive = currentScreen === step.id;
            return (
              <button
                key={step.id}
                type="button"
                onClick={() => onNavigate(step.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`relative py-2 text-sm font-medium whitespace-nowrap shrink-0 transition-colors duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-teal-700 rounded-sm ${
                  isActive
                    ? 'text-teal-800'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {step.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 -bottom-[1px] h-0.5 bg-teal-700 rounded-full"
                  />
                )}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={() => onNavigate(primaryAction.target)}
            className="min-h-[40px] px-4 py-2 text-sm font-medium text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
          >
            {primaryAction.label}
          </button>
        </div>
      </div>
    </header>
  );
}
