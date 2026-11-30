import { AlertCircle, Loader2, RotateCcw } from 'lucide-react';
import { ActionButton } from './ActionButton';
import type { SpeakingFeedbackResult } from '../types/practice';

interface SpeakingFeedbackPanelProps {
  isLoading: boolean;
  error: string | null;
  feedback: SpeakingFeedbackResult | null;
  onPractiseAgain: () => void;
}

export function SpeakingFeedbackPanel({
  isLoading,
  error,
  feedback,
  onPractiseAgain,
}: SpeakingFeedbackPanelProps) {
  if (!isLoading && !error && !feedback) {
    return null;
  }

  return (
    <section
      aria-labelledby="speaking-feedback-heading"
      className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 flex flex-col gap-6"
    >
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pb-4 border-b border-slate-100">
        <h2
          id="speaking-feedback-heading"
          className="font-display text-lg font-semibold text-slate-900"
        >
          Your Speaking Feedback
        </h2>
        <p className="text-xs sm:text-sm text-slate-500">
          Text-based expression review
        </p>
      </div>

      {isLoading && (
        <div
          aria-live="polite"
          className="py-8 flex flex-col items-center justify-center text-center gap-3"
        >
          <Loader2
            className="w-6 h-6 text-teal-700 animate-spin"
            aria-hidden="true"
          />
          <p className="text-sm font-medium text-slate-800">
            Analysing your English expression…
          </p>
          <p className="text-xs text-slate-500 max-w-sm">
            Checking grammar, technical accuracy, clarity, and practical ways to
            strengthen your explanation.
          </p>
        </div>
      )}

      {!isLoading && error && (
        <div className="space-y-4">
          <div
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 p-4 flex items-start gap-3 text-sm text-red-800"
          >
            <AlertCircle
              className="w-5 h-5 text-red-600 shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <div className="space-y-1">
              <p className="font-semibold">Could not generate feedback</p>
              <p className="leading-relaxed">{error}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <ActionButton variant="secondary" onClick={onPractiseAgain}>
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
              <span>Practise Again</span>
            </ActionButton>
          </div>
        </div>
      )}

      {!isLoading && !error && feedback && (
        <div aria-live="polite" className="space-y-4">
          <div className="rounded-xl border border-slate-200/90 bg-slate-50/60 p-5 space-y-3">
            <h3 className="font-display text-sm font-semibold text-slate-900">
              Grammar
            </h3>

            {feedback.grammarSummary && (
              <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-wrap">
                {feedback.grammarSummary}
              </p>
            )}

            {feedback.grammarCorrections.length > 0 && (
              <div className="space-y-3 pt-1">
                {feedback.grammarCorrections.map((item, index) => (
                  <div
                    key={`${item.originalSentence}-${index}`}
                    className="rounded-lg border border-slate-200 bg-white p-4 space-y-2 text-sm"
                  >
                    <p className="text-slate-600 leading-relaxed">
                      <span className="font-medium text-slate-800">
                        Original sentence:{' '}
                      </span>
                      {item.originalSentence}
                    </p>
                    <p className="text-teal-900 leading-relaxed">
                      <span className="font-medium text-teal-800">
                        Corrected sentence:{' '}
                      </span>
                      {item.correctedSentence}
                    </p>
                    <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                      <span className="font-medium text-slate-700">
                        Explanation:{' '}
                      </span>
                      {item.explanation}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="rounded-xl border border-slate-200/90 bg-slate-50/60 p-5 space-y-2">
              <h3 className="font-display text-sm font-semibold text-slate-900">
                Content Accuracy
              </h3>
              <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-wrap">
                {feedback.contentAccuracy}
              </p>
            </div>

            <div className="rounded-xl border border-slate-200/90 bg-slate-50/60 p-5 space-y-2">
              <h3 className="font-display text-sm font-semibold text-slate-900">
                Clarity
              </h3>
              <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-wrap">
                {feedback.clarity}
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200/90 bg-slate-50/60 p-5 space-y-2">
            <h3 className="font-display text-sm font-semibold text-slate-900">
              Content Improvement
            </h3>
            <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-wrap">
              {feedback.contentImprovement}
            </p>
          </div>

          <div className="rounded-xl border border-teal-200/80 bg-teal-50/50 p-5 space-y-2">
            <h3 className="font-display text-sm font-semibold text-teal-900">
              Better Expression
            </h3>
            <p className="text-base text-slate-900 leading-relaxed whitespace-pre-wrap">
              {feedback.betterExpression}
            </p>
          </div>

          <div className="rounded-xl border border-slate-200/90 bg-slate-50/60 p-5 space-y-2">
            <h3 className="font-display text-sm font-semibold text-slate-900">
              Improvement Tip
            </h3>
            <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-wrap">
              {feedback.improvementTip}
            </p>
          </div>

          <div className="pt-2 flex flex-wrap items-center gap-3">
            <ActionButton onClick={onPractiseAgain}>
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
              <span>Practise Again</span>
            </ActionButton>
          </div>
        </div>
      )}
    </section>
  );
}
