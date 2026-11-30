import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  HelpCircle,
  Loader2,
  Mic,
  RefreshCw,
  RotateCcw,
  Square,
  Volume2,
} from 'lucide-react';
import { ActionButton } from './ActionButton';
import type {
  EnglishConversionResult,
  LanguageId,
  SpeechLocale,
} from '../types/practice';

interface FollowUpQuestionPanelProps {
  languageId: LanguageId;
  languageName: string;
  speechLocale: SpeechLocale;
  isLoading: boolean;
  error: string | null;
  question: string | null;
  isSpeechSupported: boolean;
  isRequestingPermission: boolean;
  isListening: boolean;
  isMainListening: boolean;
  answerTranscript: string;
  answerInterimTranscript: string;
  answerError: string | null;
  isConvertingAnswer: boolean;
  answerConversionError: string | null;
  answerConversionResult: EnglishConversionResult | null;
  isSpeakingAnswerAudio: boolean;
  isSpeechSynthesisSupported: boolean;
  speechError: string | null;
  onAnswerStart: () => void;
  onAnswerStop: () => void;
  onTryAgainAnswer: () => void;
  onFallbackAnswerChange: (value: string) => void;
  onConvertAnswer: () => void;
  onListenAnswerEnglish: (text: string) => void;
  onStopAnswerAudio: () => void;
  onGenerateAnother: () => void;
}

export function FollowUpQuestionPanel({
  languageId,
  languageName,
  speechLocale,
  isLoading,
  error,
  question,
  isSpeechSupported,
  isRequestingPermission,
  isListening,
  isMainListening,
  answerTranscript,
  answerInterimTranscript,
  answerError,
  isConvertingAnswer,
  answerConversionError,
  answerConversionResult,
  isSpeakingAnswerAudio,
  isSpeechSynthesisSupported,
  speechError,
  onAnswerStart,
  onAnswerStop,
  onTryAgainAnswer,
  onFallbackAnswerChange,
  onConvertAnswer,
  onListenAnswerEnglish,
  onStopAnswerAudio,
  onGenerateAnother,
}: FollowUpQuestionPanelProps) {
  if (!isLoading && !error && !question) {
    return null;
  }

  const hasFinalAnswer = Boolean(answerTranscript.trim());
  const hasAnyAnswer = Boolean(
    answerTranscript.trim() || answerInterimTranscript.trim()
  );
  const showAnswerInEnglishSection =
    isConvertingAnswer ||
    Boolean(answerConversionError) ||
    Boolean(answerConversionResult);

  return (
    <section
      aria-labelledby="ai-follow-up-question-heading"
      className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 flex flex-col gap-5"
    >
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pb-4 border-b border-slate-100">
        <h2
          id="ai-follow-up-question-heading"
          className="font-display text-lg font-semibold text-slate-900"
        >
          AI Follow-up Question
        </h2>
        <p className="text-xs sm:text-sm text-slate-500">
          Respond in {languageName} ({speechLocale})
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
            Generating a follow-up question…
          </p>
          <p className="text-xs text-slate-500 max-w-sm">
            Creating a relevant question based on your explanation.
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
              <p className="font-semibold">
                Could not generate follow-up question
              </p>
              <p className="leading-relaxed">{error}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <ActionButton variant="secondary" onClick={onGenerateAnother}>
              <RefreshCw className="w-4 h-4" aria-hidden="true" />
              <span>Generate Another Question</span>
            </ActionButton>
          </div>
        </div>
      )}

      {!isLoading && !error && question && (
        <div className="space-y-5">
          <div
            aria-live="polite"
            className="rounded-xl bg-teal-50/50 border border-teal-200/80 p-5 text-base sm:text-lg text-slate-900 leading-relaxed whitespace-pre-wrap"
          >
            {question}
          </div>

          {isRequestingPermission && (
            <p className="text-xs sm:text-sm font-medium text-teal-800">
              Requesting microphone permission… Please allow access in your
              browser prompt.
            </p>
          )}

          {isListening && (
            <p className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-red-700">
              <span
                className="w-2 h-2 rounded-full bg-red-600 animate-pulse"
                aria-hidden="true"
              />
              <span>
                Listening in {languageName} ({speechLocale}) · Recording active
              </span>
            </p>
          )}

          {answerError && (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 flex items-start gap-2.5 text-xs sm:text-sm text-red-800"
            >
              <AlertCircle
                className="w-4 h-4 text-red-600 shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <p className="leading-relaxed">{answerError}</p>
            </div>
          )}

          {!isSpeechSupported ? (
            <div className="space-y-3">
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 flex items-start gap-3 text-xs sm:text-sm text-amber-900">
                <AlertTriangle
                  className="w-4 h-4 text-amber-700 shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <p className="leading-relaxed">
                  Voice recognition is not supported in this browser. You can
                  type your follow-up answer in {languageName} below.
                </p>
              </div>
              <div className="space-y-1.5">
                <label
                  htmlFor="follow-up-fallback-answer"
                  className="text-xs font-medium text-slate-600"
                >
                  Your answer ({languageName})
                </label>
                <textarea
                  id="follow-up-fallback-answer"
                  value={answerTranscript}
                  onChange={(e) => onFallbackAnswerChange(e.target.value)}
                  placeholder={`Type your answer in ${languageName}…`}
                  rows={3}
                  className="w-full rounded-xl border border-slate-300 bg-slate-50/50 p-3.5 text-sm sm:text-base text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20 resize-y"
                />
              </div>
            </div>
          ) : (
            (hasAnyAnswer || isListening) && (
              <div className="space-y-2">
                <p className="text-xs font-medium text-slate-500">
                  Your answer ({languageName})
                </p>
                <div
                  aria-live="polite"
                  className="min-h-[84px] rounded-xl bg-slate-50/70 border border-slate-200/90 p-4 text-sm sm:text-base leading-relaxed whitespace-pre-wrap"
                >
                  {answerTranscript && (
                    <span className="text-slate-900">{answerTranscript}</span>
                  )}
                  {answerTranscript && answerInterimTranscript && ' '}
                  {answerInterimTranscript && (
                    <span className="text-slate-500">
                      {answerInterimTranscript}
                    </span>
                  )}
                  {!hasAnyAnswer && isListening && (
                    <span className="text-slate-500">
                      Speak your answer in {languageName}…
                    </span>
                  )}
                </div>
              </div>
            )
          )}

          <div className="flex flex-wrap items-center gap-3">
            {isListening ? (
              <ActionButton
                onClick={onAnswerStop}
                aria-pressed={true}
                className="!bg-red-600 hover:!bg-red-700 !text-white"
              >
                <Square
                  className="w-4 h-4 fill-current"
                  aria-hidden="true"
                />
                <span>Stop Recording</span>
              </ActionButton>
            ) : (
              <ActionButton
                onClick={onAnswerStart}
                disabled={
                  !isSpeechSupported ||
                  isRequestingPermission ||
                  isMainListening ||
                  isLoading ||
                  isConvertingAnswer
                }
              >
                <Mic className="w-4 h-4" aria-hidden="true" />
                <span>Answer Follow-up Question</span>
              </ActionButton>
            )}

            {!isListening && hasFinalAnswer && (
              <ActionButton
                onClick={onConvertAnswer}
                disabled={isConvertingAnswer || isRequestingPermission || isLoading}
              >
                {isConvertingAnswer ? (
                  <>
                    <Loader2
                      className="w-4 h-4 animate-spin"
                      aria-hidden="true"
                    />
                    <span>Converting…</span>
                  </>
                ) : (
                  <>
                    <span>Convert Answer to Simple English</span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </>
                )}
              </ActionButton>
            )}

            {!isListening &&
              !showAnswerInEnglishSection &&
              (hasFinalAnswer || Boolean(answerError)) && (
                <ActionButton
                  variant="secondary"
                  onClick={onTryAgainAnswer}
                  disabled={isRequestingPermission || isLoading}
                >
                  <RotateCcw className="w-4 h-4" aria-hidden="true" />
                  <span>Try Again</span>
                </ActionButton>
              )}
          </div>

          {showAnswerInEnglishSection && (
            <section
              aria-labelledby="your-answer-in-english-heading"
              className="pt-5 border-t border-slate-100 space-y-4"
            >
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1">
                <h3
                  id="your-answer-in-english-heading"
                  className="font-display text-base font-semibold text-slate-900"
                >
                  Your Answer in English
                </h3>
                <p className="text-xs text-slate-500">
                  {languageId === 'english'
                    ? 'Grammar & sentence improvements'
                    : 'Simple, natural English'}
                </p>
              </div>

              {isConvertingAnswer && (
                <div
                  aria-live="polite"
                  className="py-6 flex flex-col items-center justify-center text-center gap-2.5"
                >
                  <Loader2
                    className="w-5 h-5 text-teal-700 animate-spin"
                    aria-hidden="true"
                  />
                  <p className="text-sm font-medium text-slate-800">
                    Converting your answer to simple English…
                  </p>
                  <p className="text-xs text-slate-500 max-w-sm">
                    Keeping your original meaning and technical terms intact.
                  </p>
                </div>
              )}

              {!isConvertingAnswer && answerConversionError && (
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
                      <p className="font-semibold">
                        Could not convert answer to English
                      </p>
                      <p className="leading-relaxed">{answerConversionError}</p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <ActionButton
                      variant="secondary"
                      onClick={onTryAgainAnswer}
                      disabled={isRequestingPermission || isLoading}
                    >
                      <RotateCcw className="w-4 h-4" aria-hidden="true" />
                      <span>Try Again</span>
                    </ActionButton>
                  </div>
                </div>
              )}

              {!isConvertingAnswer &&
                !answerConversionError &&
                answerConversionResult?.isUnclear && (
                  <div className="space-y-4">
                    <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 flex items-start gap-3 text-sm text-amber-900">
                      <HelpCircle
                        className="w-5 h-5 text-amber-700 shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                      <div className="space-y-1">
                        <p className="font-semibold">
                          Your answer was not clear enough to convert accurately
                        </p>
                        <p className="leading-relaxed text-amber-800">
                          {answerConversionResult.explanation ||
                            'Some parts of your answer were unclear. Please record your answer again.'}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                      <ActionButton
                        variant="secondary"
                        onClick={onTryAgainAnswer}
                        disabled={isRequestingPermission || isLoading}
                      >
                        <RotateCcw className="w-4 h-4" aria-hidden="true" />
                        <span>Try Again</span>
                      </ActionButton>
                    </div>
                  </div>
                )}

              {!isConvertingAnswer &&
                !answerConversionError &&
                answerConversionResult &&
                !answerConversionResult.isUnclear && (
                  <div className="space-y-4">
                    <div
                      aria-live="polite"
                      className="rounded-xl bg-teal-50/50 border border-teal-200/80 p-4 sm:p-5 text-base text-slate-900 leading-relaxed whitespace-pre-wrap"
                    >
                      {answerConversionResult.englishExpression}
                    </div>

                    {answerConversionResult.explanation && (
                      <div className="space-y-1">
                        <p className="text-xs font-medium text-slate-500">
                          {languageId === 'english'
                            ? 'Grammar and sentence improvements'
                            : 'Expression note'}
                        </p>
                        <p className="text-sm text-slate-700 leading-relaxed">
                          {answerConversionResult.explanation}
                        </p>
                      </div>
                    )}

                    {speechError && (
                      <p role="alert" className="text-xs text-red-700">
                        {speechError}
                      </p>
                    )}

                    {!isSpeechSynthesisSupported && (
                      <p className="text-xs text-slate-500">
                        Audio playback is not supported in this browser.
                      </p>
                    )}

                    <div className="flex flex-wrap items-center gap-3">
                      <ActionButton
                        onClick={() =>
                          isSpeakingAnswerAudio
                            ? onStopAnswerAudio()
                            : onListenAnswerEnglish(
                                answerConversionResult.englishExpression
                              )
                        }
                        disabled={!isSpeechSynthesisSupported}
                      >
                        {isSpeakingAnswerAudio ? (
                          <>
                            <Square
                              className="w-4 h-4 fill-current"
                              aria-hidden="true"
                            />
                            <span>Stop Listening</span>
                          </>
                        ) : (
                          <>
                            <Volume2 className="w-4 h-4" aria-hidden="true" />
                            <span>Listen to English</span>
                          </>
                        )}
                      </ActionButton>

                      <ActionButton
                        variant="secondary"
                        onClick={onTryAgainAnswer}
                        disabled={isRequestingPermission || isLoading}
                      >
                        <RotateCcw className="w-4 h-4" aria-hidden="true" />
                        <span>Try Again</span>
                      </ActionButton>
                    </div>
                  </div>
                )}
            </section>
          )}

          <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-slate-500">
              Ready for a different angle?
            </p>
            <ActionButton
              variant="secondary"
              onClick={onGenerateAnother}
              disabled={
                isLoading ||
                isListening ||
                isRequestingPermission ||
                isConvertingAnswer
              }
            >
              <RefreshCw className="w-4 h-4" aria-hidden="true" />
              <span>Generate Another Question</span>
            </ActionButton>
          </div>
        </div>
      )}
    </section>
  );
}
