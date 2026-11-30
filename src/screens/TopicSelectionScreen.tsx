import { ArrowRight, Briefcase, Cpu, MessageSquare } from 'lucide-react';
import type { ReactNode } from 'react';
import { ActionButton } from '../components/ActionButton';
import { SelectionCard } from '../components/SelectionCard';
import { StepBreadcrumb } from '../components/StepBreadcrumb';
import { LANGUAGE_OPTIONS, TOPIC_OPTIONS } from '../data/practiceOptions';
import type { LanguageId, ScreenId, TopicId } from '../types/practice';

interface TopicSelectionScreenProps {
  selectedLanguage: LanguageId;
  selectedTopic: TopicId;
  onSelectTopic: (topic: TopicId) => void;
  onContinue: () => void;
  onNavigate: (screen: ScreenId) => void;
}

const TOPIC_ICONS: Record<TopicId, ReactNode> = {
  'technical-concept': <Cpu className="w-5 h-5" />,
  'interview-practice': <Briefcase className="w-5 h-5" />,
  'general-speaking': <MessageSquare className="w-5 h-5" />,
};

export function TopicSelectionScreen({
  selectedLanguage,
  selectedTopic,
  onSelectTopic,
  onContinue,
  onNavigate,
}: TopicSelectionScreenProps) {
  const activeLanguage = LANGUAGE_OPTIONS.find(
    (lang) => lang.id === selectedLanguage
  );
  const activeTopic = TOPIC_OPTIONS.find((topic) => topic.id === selectedTopic);

  return (
    <div className="space-y-8">
      <StepBreadcrumb
        currentScreen="topic"
        backTarget="language"
        backLabel="Back to Language"
        onNavigate={onNavigate}
      />

      <div className="space-y-2 max-w-2xl">
        <p className="text-sm font-medium text-teal-800">
          Speaking in {activeLanguage?.name ?? 'Telugu'}
        </p>
        <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 text-balance">
          Choose a practice topic
        </h1>
        <p className="text-base text-slate-600 leading-relaxed">
          Pick the kind of speaking situation you want to prepare for today.
        </p>
      </div>

      <div
        role="group"
        aria-label="Practice topic options"
        className="grid grid-cols-1 md:grid-cols-3 gap-5"
      >
        {TOPIC_OPTIONS.map((topic) => (
          <SelectionCard
            key={topic.id}
            title={topic.title}
            metaText={topic.contextLabel}
            description={topic.description}
            selected={selectedTopic === topic.id}
            onSelect={() => onSelectTopic(topic.id)}
            icon={TOPIC_ICONS[topic.id]}
          />
        ))}
      </div>

      <div className="pt-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-t border-slate-200">
        <p className="text-sm text-slate-600">
          Selected topic:{' '}
          <span className="font-semibold text-slate-900">
            {activeTopic?.title ?? 'Explain a technical concept'}
          </span>
        </p>

        <div className="flex flex-wrap items-center gap-3">
          <ActionButton
            variant="secondary"
            size="lg"
            onClick={() => onNavigate('language')}
          >
            Back
          </ActionButton>
          <ActionButton size="lg" onClick={onContinue}>
            <span>Start Practice</span>
            <ArrowRight className="w-5 h-5" aria-hidden="true" />
          </ActionButton>
        </div>
      </div>
    </div>
  );
}
