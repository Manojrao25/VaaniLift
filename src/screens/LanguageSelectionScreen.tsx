import { ArrowRight, Languages } from 'lucide-react';
import { ActionButton } from '../components/ActionButton';
import { SelectionCard } from '../components/SelectionCard';
import { StepBreadcrumb } from '../components/StepBreadcrumb';
import { LANGUAGE_OPTIONS } from '../data/practiceOptions';
import type { LanguageId, ScreenId } from '../types/practice';

interface LanguageSelectionScreenProps {
  selectedLanguage: LanguageId;
  onSelectLanguage: (language: LanguageId) => void;
  onContinue: () => void;
  onNavigate: (screen: ScreenId) => void;
}

export function LanguageSelectionScreen({
  selectedLanguage,
  onSelectLanguage,
  onContinue,
  onNavigate,
}: LanguageSelectionScreenProps) {
  const activeLanguage = LANGUAGE_OPTIONS.find(
    (lang) => lang.id === selectedLanguage
  );

  return (
    <div className="space-y-8">
      <StepBreadcrumb
        currentScreen="language"
        backTarget="welcome"
        backLabel="Back to Welcome"
        onNavigate={onNavigate}
      />

      <div className="space-y-2 max-w-2xl">
        <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 text-balance">
          Choose your speaking language
        </h1>
        <p className="text-base text-slate-600 leading-relaxed">
          Select the language you want to speak in during this session. You can
          always come back and switch languages anytime.
        </p>
      </div>

      <div
        role="group"
        aria-label="Language options"
        className="grid grid-cols-1 md:grid-cols-3 gap-5"
      >
        {LANGUAGE_OPTIONS.map((language) => (
          <SelectionCard
            key={language.id}
            title={language.name}
            secondaryTitle={
              language.nativeLabel !== language.name
                ? language.nativeLabel
                : undefined
            }
            metaText={language.roleSummary}
            description={language.guidance}
            selected={selectedLanguage === language.id}
            onSelect={() => onSelectLanguage(language.id)}
            icon={<Languages className="w-5 h-5" />}
          />
        ))}
      </div>

      <div className="pt-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-t border-slate-200">
        <p className="text-sm text-slate-600">
          Selected language:{' '}
          <span className="font-semibold text-slate-900">
            {activeLanguage?.name ?? 'Telugu'}
          </span>
        </p>

        <ActionButton size="lg" onClick={onContinue}>
          <span>Continue to Topic</span>
          <ArrowRight className="w-5 h-5" aria-hidden="true" />
        </ActionButton>
      </div>
    </div>
  );
}
