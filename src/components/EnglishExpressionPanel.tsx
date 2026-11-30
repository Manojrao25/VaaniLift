import {
  AlertCircle,
  HelpCircle,
  Loader2,
  RotateCcw,
  Square,
  Volume2,
} from 'lucide-react';
import { ActionButton } from './ActionButton';
import type { EnglishConversionResult, LanguageId } from '../types/practice';

interface EnglishExpressionPanelProps {
  languageId: LanguageId;
  isConverting: boolean;
  conversionError: string | null;
  result: EnglishConversionResult | null;
  isSpeaking: boolean;
  isSpeechSynthesisSupported: boolean;
  speechError: string | null;
  onListen: (text: string) => void;
  onStopListeningAudio: () => void;
  onTryAgain: () => void;
}

export function EnglishExpressionPanel({
  languageId,
  isConverting,
  conversionError,
  result,
  isSpeaking,
  isSpeechSynthesisSupported,
  speechError,
  onListen,
  onStopListeningAudio,
  onTryAgain,
}: EnglishExpressionPanelProps) {
  if (!isConverting && !conversionError && !result) {
    return null;
  }

  const modeSubtitle =
    languageId === 'english'
      ? 'Grammar & sentence improvements'
      : 'Simple, natural English';

  return (
    <section
      aria-labelledby="expressed-english-heading"
      className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 flex flex-col gap-5"
    >
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pb-4 border-b border-slate-100">
        <h2
          id="expressed-english-heading"
          className="font-display text-lg font-semibold text-slate-900"
        >
          Expressed in English
        </h2>
        <p className="text-xs sm:text-sm text-slate-500">{modeSubtitle}</p>
      </div>

      {isConverting && (
        <div
          aria-live="polite"
          className="py-8 flex flex-col items-center justify-center text-center gap-3"
        >
          <Loader2
            className="w-6 h-6 text-teal-700 animate-spin"
            aria-hidden="true"
          />
          <p className="text-sm font-medium text-slate-800">
            Converting your speech to simple English…
          </p>
          <p className="text-xs text-slate-500 max-w-sm">
            Keeping your original meaning and technical terms intact.
          </p>
        </div>
      )}

      {!isConverting && conversionError && (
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
              <p className="font-semibold">Could not express in English</p>
              <p className="leading-relaxed">{conversionError}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <ActionButton variant="secondary" onClick={onTryAgain}>
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
              <span>Try Again</span>
            </ActionButton>
          </div>
        </div>
      )}

      {!isConverting && !conversionError && result?.isUnclear && (
        <div className="space-y-5">
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-5 flex items-start gap-3 text-sm text-amber-900">
            <HelpCircle
              className="w-5 h-5 text-amber-700 shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <div className="space-y-1.5">
              <p className="font-semibold">
                Your speech was not clear enough to convert accurately
              </p>
              <p className="leading-relaxed text-amber-800">
                {result.explanation ||
                  'Some parts of the recognised speech were incomplete or unclear. Please try speaking again clearly.'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <ActionButton variant="secondary" onClick={onTryAgain}>
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
              <span>Try Again</span>
            </ActionButton>
          </div>
        </div>
      )}

      {!isConverting && !conversionError && result && !result.isUnclear && (
        <div className="space-y-5">
          <div
            aria-live="polite"
            className="rounded-xl bg-teal-50/50 border border-teal-200/80 p-5 text-base sm:text-lg text-slate-900 leading-relaxed whitespace-pre-wrap"
          >
            {result.englishExpression}
          </div>

          {result.explanation && (
            <div className="space-y-1">
              <p className="text-xs font-medium text-slate-500">
                {languageId === 'english'
                  ? 'Grammar and sentence improvements'
                  : 'Expression note'}
              </p>
              <p className="text-sm text-slate-700 leading-relaxed">
                {result.explanation}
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

          <div className="pt-1 flex flex-wrap items-center gap-3">
            <ActionButton
              onClick={() =>
                isSpeaking
                  ? onStopListeningAudio()
                  : onListen(result.englishExpression)
              }
              disabled={!isSpeechSynthesisSupported}
            >
              {isSpeaking ? (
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

            <ActionButton variant="secondary" onClick={onTryAgain}>
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
              <span>Try Again</span>
            </ActionButton>
          </div>
        </div>
      )}
    </section>
  );
}
