import { ArrowRight, Loader2, MessageSquareText } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActionButton } from '../components/ActionButton';
import { EnglishExpressionPanel } from '../components/EnglishExpressionPanel';
import { FollowUpQuestionPanel } from '../components/FollowUpQuestionPanel';
import { MicrophoneControl } from '../components/MicrophoneControl';
import { SpeakingFeedbackPanel } from '../components/SpeakingFeedbackPanel';
import { StepBreadcrumb } from '../components/StepBreadcrumb';
import { TranscriptPanel } from '../components/TranscriptPanel';
import { LANGUAGE_OPTIONS, TOPIC_OPTIONS } from '../data/practiceOptions';
import { useSpeechRecognition } from '../hooks/useSpeechRecognition';
import { useSpeechSynthesis } from '../hooks/useSpeechSynthesis';
import type {
  EnglishConversionResult,
  FollowUpQuestionExchange,
  FollowUpQuestionResult,
  LanguageId,
  ScreenId,
  SpeakingFeedbackResult,
  TopicId,
} from '../types/practice';

interface SpeakingPracticeScreenProps {
  selectedLanguage: LanguageId;
  selectedTopic: TopicId;
  onNavigate: (screen: ScreenId) => void;
}

type ParsedApiResponse<T> =
  | { ok: true; data: T }
  | { ok: false; error: string };

async function readApiJsonResponse<T extends object>(
  response: Response,
  actionLabel: string
): Promise<ParsedApiResponse<T>> {
  const contentType = response.headers.get('content-type') ?? '';
  const rawText = await response.text().catch(() => '');
  const trimmed = rawText.trim();

  let parsed: (T & { error?: unknown }) | null = null;
  if (trimmed) {
    try {
      const jsonValue: unknown = JSON.parse(trimmed);
      if (
        typeof jsonValue === 'object' &&
        jsonValue !== null &&
        !Array.isArray(jsonValue)
      ) {
        parsed = jsonValue as T & { error?: unknown };
      }
    } catch {
      parsed = null;
    }
  }

  if (!response.ok) {
    if (parsed && typeof parsed.error === 'string' && parsed.error.trim()) {
      return { ok: false, error: parsed.error.trim() };
    }
    return {
      ok: false,
      error: `${actionLabel} failed (HTTP ${response.status}). Please try again.`,
    };
  }

  if (!parsed) {
    if (
      response.redirected ||
      contentType.toLowerCase().includes('text/html') ||
      trimmed.startsWith('<')
    ) {
      return {
        ok: false,
        error: `The server is restarting or reloading. Please try again in a moment.`,
      };
    }

    return {
      ok: false,
      error: `${actionLabel} received an empty or invalid JSON response (HTTP ${response.status}). Please try again.`,
    };
  }

  return { ok: true, data: parsed };
}

export function SpeakingPracticeScreen({
  selectedLanguage,
  selectedTopic,
  onNavigate,
}: SpeakingPracticeScreenProps) {
  const activeLanguage =
    LANGUAGE_OPTIONS.find((lang) => lang.id === selectedLanguage) ??
    LANGUAGE_OPTIONS[0];
  const activeTopic =
    TOPIC_OPTIONS.find((topic) => topic.id === selectedTopic) ??
    TOPIC_OPTIONS[0];

  const {
    isSupported,
    isRequestingPermission,
    isListening,
    transcript,
    interimTranscript,
    error,
    startListening,
    stopListening,
    clearTranscript,
    setTranscript,
  } = useSpeechRecognition(activeLanguage.speechLocale);

  const {
    isSupported: isFollowUpSpeechSupported,
    isRequestingPermission: isFollowUpRequestingPermission,
    isListening: isFollowUpListening,
    transcript: followUpAnswerTranscript,
    interimTranscript: followUpAnswerInterimTranscript,
    error: followUpAnswerError,
    startListening: startFollowUpListening,
    stopListening: stopFollowUpListening,
    cancelListening: cancelFollowUpListening,
    clearTranscript: clearFollowUpTranscript,
    setTranscript: setFollowUpTranscript,
  } = useSpeechRecognition(activeLanguage.speechLocale);

  const {
    isSupported: isSpeechSynthesisSupported,
    isSpeaking,
    speechError,
    speak,
    stop: stopSpeakingAudio,
  } = useSpeechSynthesis();

  const [isConverting, setIsConverting] = useState(false);
  const [conversionResult, setConversionResult] =
    useState<EnglishConversionResult | null>(null);
  const [conversionError, setConversionError] = useState<string | null>(null);

  const [isFetchingFeedback, setIsFetchingFeedback] = useState(false);
  const [feedbackResult, setFeedbackResult] =
    useState<SpeakingFeedbackResult | null>(null);
  const [feedbackError, setFeedbackError] = useState<string | null>(null);

  const [speakingSource, setSpeakingSource] = useState<
    'main' | 'follow-up' | null
  >(null);

  const [isFetchingFollowUp, setIsFetchingFollowUp] = useState(false);
  const [followUpQuestion, setFollowUpQuestion] = useState<string | null>(null);
  const [followUpError, setFollowUpError] = useState<string | null>(null);
  const [previousQuestions, setPreviousQuestions] = useState<string[]>([]);
  const [previousAnswers, setPreviousAnswers] = useState<
    FollowUpQuestionExchange[]
  >([]);

  const [isConvertingFollowUpAnswer, setIsConvertingFollowUpAnswer] =
    useState(false);
  const [followUpAnswerConversion, setFollowUpAnswerConversion] =
    useState<EnglishConversionResult | null>(null);
  const [followUpAnswerConversionError, setFollowUpAnswerConversionError] =
    useState<string | null>(null);

  const conversionAbortRef = useRef<AbortController | null>(null);
  const feedbackAbortRef = useRef<AbortController | null>(null);
  const followUpAbortRef = useRef<AbortController | null>(null);
  const answerConversionAbortRef = useRef<AbortController | null>(null);

  const resetFeedbackState = useCallback(() => {
    if (feedbackAbortRef.current) {
      feedbackAbortRef.current.abort();
      feedbackAbortRef.current = null;
    }
    setIsFetchingFeedback(false);
    setFeedbackResult(null);
    setFeedbackError(null);
  }, []);

  const resetFollowUpAnswerConversion = useCallback(() => {
    if (answerConversionAbortRef.current) {
      answerConversionAbortRef.current.abort();
      answerConversionAbortRef.current = null;
    }
    setIsConvertingFollowUpAnswer(false);
    setFollowUpAnswerConversion(null);
    setFollowUpAnswerConversionError(null);
  }, []);

  const resetFollowUpState = useCallback(() => {
    if (followUpAbortRef.current) {
      followUpAbortRef.current.abort();
      followUpAbortRef.current = null;
    }
    cancelFollowUpListening();
    clearFollowUpTranscript();
    resetFollowUpAnswerConversion();
    setIsFetchingFollowUp(false);
    setFollowUpQuestion(null);
    setFollowUpError(null);
    setPreviousQuestions([]);
    setPreviousAnswers([]);
  }, [
    cancelFollowUpListening,
    clearFollowUpTranscript,
    resetFollowUpAnswerConversion,
  ]);

  const resetConversionState = useCallback(() => {
    if (conversionAbortRef.current) {
      conversionAbortRef.current.abort();
      conversionAbortRef.current = null;
    }
    stopSpeakingAudio();
    setSpeakingSource(null);
    setIsConverting(false);
    setConversionResult(null);
    setConversionError(null);
    resetFeedbackState();
    resetFollowUpState();
  }, [stopSpeakingAudio, resetFeedbackState, resetFollowUpState]);

  useEffect(() => {
    if (!isSpeaking) {
      setSpeakingSource(null);
    }
  }, [isSpeaking]);

  useEffect(() => {
    resetConversionState();
  }, [selectedLanguage, selectedTopic, resetConversionState]);

  useEffect(() => {
    return () => {
      if (conversionAbortRef.current) {
        conversionAbortRef.current.abort();
      }
      if (feedbackAbortRef.current) {
        feedbackAbortRef.current.abort();
      }
      if (followUpAbortRef.current) {
        followUpAbortRef.current.abort();
      }
      if (answerConversionAbortRef.current) {
        answerConversionAbortRef.current.abort();
      }
    };
  }, []);

  const handleStartRecording = useCallback(() => {
    resetConversionState();
    void startListening();
  }, [resetConversionState, startListening]);

  const handleClearAll = useCallback(() => {
    resetConversionState();
    clearTranscript();
  }, [resetConversionState, clearTranscript]);

  const handlePractiseAgain = useCallback(() => {
    resetConversionState();
    clearTranscript();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [resetConversionState, clearTranscript]);

  const handleFallbackTextChange = useCallback(
    (value: string) => {
      setTranscript(value);
      if (
        conversionResult ||
        conversionError ||
        feedbackResult ||
        feedbackError
      ) {
        resetConversionState();
      }
    },
    [
      setTranscript,
      conversionResult,
      conversionError,
      feedbackResult,
      feedbackError,
      resetConversionState,
    ]
  );

  const fetchFollowUpQuestion = useCallback(
    async ({
      originalText,
      englishText,
      askedQuestions,
      recordedAnswers,
    }: {
      originalText: string;
      englishText: string;
      askedQuestions: string[];
      recordedAnswers: FollowUpQuestionExchange[];
    }) => {
      if (followUpAbortRef.current) {
        followUpAbortRef.current.abort();
      }
      const controller = new AbortController();
      followUpAbortRef.current = controller;

      setIsFetchingFollowUp(true);
      setFollowUpError(null);
      setFollowUpQuestion(null);

      try {
        const response = await fetch('/api/follow-up-question', {
          method: 'POST',
          credentials: 'same-origin',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            originalText,
            englishText,
            language: activeLanguage.id,
            topic: activeTopic.id,
            previousQuestions: askedQuestions,
            previousAnswers: recordedAnswers,
          }),
          signal: controller.signal,
        });

        const parsed = await readApiJsonResponse<Partial<FollowUpQuestionResult>>(
          response,
          'Follow-up question'
        );

        if (!parsed.ok) {
          setFollowUpError(parsed.error);
          return;
        }

        const data = parsed.data;

        if (
          typeof data.question !== 'string' ||
          !data.question.trim()
        ) {
          setFollowUpError(
            'Received an empty follow-up question from the server. Please try again.'
          );
          return;
        }

        setFollowUpQuestion(data.question.trim());
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') {
          return;
        }
        setFollowUpError(
          'Could not reach the server to generate a follow-up question. Please check your connection and try again.'
        );
      } finally {
        if (followUpAbortRef.current === controller) {
          followUpAbortRef.current = null;
          setIsFetchingFollowUp(false);
        }
      }
    },
    [activeLanguage.id, activeTopic.id]
  );

  const handleConvertToEnglish = useCallback(async () => {
    const trimmed = transcript.trim();
    if (!trimmed || isListening || isConverting) {
      return;
    }

    if (conversionAbortRef.current) {
      conversionAbortRef.current.abort();
    }
    const controller = new AbortController();
    conversionAbortRef.current = controller;

    stopSpeakingAudio();
    resetFeedbackState();
    resetFollowUpState();
    setIsConverting(true);
    setConversionError(null);
    setConversionResult(null);

    try {
      const response = await fetch('/api/express-english', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: trimmed,
          language: activeLanguage.id,
          topic: activeTopic.id,
        }),
        signal: controller.signal,
      });

      const parsed = await readApiJsonResponse<Partial<EnglishConversionResult>>(
        response,
        'AI conversion'
      );

      if (!parsed.ok) {
        setConversionError(parsed.error);
        return;
      }

      const data = parsed.data;

      if (
        typeof data.isUnclear !== 'boolean' ||
        typeof data.englishExpression !== 'string'
      ) {
        setConversionError(
          'Received an incomplete conversion response from the server. Please try again.'
        );
        return;
      }

      const nextResult: EnglishConversionResult = {
        isUnclear: data.isUnclear,
        englishExpression: data.englishExpression,
        explanation: typeof data.explanation === 'string' ? data.explanation : '',
      };

      setConversionResult(nextResult);

      if (!nextResult.isUnclear && nextResult.englishExpression.trim()) {
        void fetchFollowUpQuestion({
          originalText: trimmed,
          englishText: nextResult.englishExpression.trim(),
          askedQuestions: [],
          recordedAnswers: [],
        });
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        return;
      }
      setConversionError(
        'Could not reach the server to convert your speech. Please check your connection and try again.'
      );
    } finally {
      if (conversionAbortRef.current === controller) {
        conversionAbortRef.current = null;
        setIsConverting(false);
      }
    }
  }, [
    transcript,
    isListening,
    isConverting,
    stopSpeakingAudio,
    resetFeedbackState,
    resetFollowUpState,
    activeLanguage.id,
    activeTopic.id,
    fetchFollowUpQuestion,
  ]);

  const canRequestFeedback = Boolean(
    !isConverting &&
      !conversionError &&
      conversionResult &&
      !conversionResult.isUnclear &&
      conversionResult.englishExpression.trim() &&
      transcript.trim()
  );

  const handleGetSpeakingFeedback = useCallback(async () => {
    if (!canRequestFeedback || !conversionResult || isFetchingFeedback) {
      return;
    }

    if (feedbackAbortRef.current) {
      feedbackAbortRef.current.abort();
    }
    const controller = new AbortController();
    feedbackAbortRef.current = controller;

    setIsFetchingFeedback(true);
    setFeedbackError(null);
    setFeedbackResult(null);

    try {
      const response = await fetch('/api/speaking-feedback', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          originalText: transcript.trim(),
          language: activeLanguage.id,
          englishText: conversionResult.englishExpression.trim(),
          topic: activeTopic.id,
        }),
        signal: controller.signal,
      });

      const parsed = await readApiJsonResponse<Partial<SpeakingFeedbackResult>>(
        response,
        'Speaking feedback'
      );

      if (!parsed.ok) {
        setFeedbackError(parsed.error);
        return;
      }

      const data = parsed.data;

      if (
        typeof data.grammarSummary !== 'string' ||
        !Array.isArray(data.grammarCorrections) ||
        typeof data.contentAccuracy !== 'string' ||
        typeof data.clarity !== 'string' ||
        typeof data.contentImprovement !== 'string' ||
        typeof data.betterExpression !== 'string' ||
        typeof data.improvementTip !== 'string'
      ) {
        setFeedbackError(
          'Received an incomplete feedback response from the server. Please try again.'
        );
        return;
      }

      setFeedbackResult({
        grammarSummary: data.grammarSummary,
        grammarCorrections: data.grammarCorrections,
        contentAccuracy: data.contentAccuracy,
        clarity: data.clarity,
        contentImprovement: data.contentImprovement,
        betterExpression: data.betterExpression,
        improvementTip: data.improvementTip,
      });
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        return;
      }
      setFeedbackError(
        'Could not reach the server to generate feedback. Please check your connection and try again.'
      );
    } finally {
      if (feedbackAbortRef.current === controller) {
        feedbackAbortRef.current = null;
        setIsFetchingFeedback(false);
      }
    }
  }, [
    canRequestFeedback,
    conversionResult,
    isFetchingFeedback,
    transcript,
    activeLanguage.id,
    activeTopic.id,
  ]);

  const handleListenMainEnglish = useCallback(
    (text: string) => {
      setSpeakingSource('main');
      speak(text);
    },
    [speak]
  );

  const handleListenFollowUpAnswerEnglish = useCallback(
    (text: string) => {
      setSpeakingSource('follow-up');
      speak(text);
    },
    [speak]
  );

  const handleStopAnySpeakingAudio = useCallback(() => {
    stopSpeakingAudio();
    setSpeakingSource(null);
  }, [stopSpeakingAudio]);

  const handleStartFollowUpAnswer = useCallback(() => {
    if (isListening) {
      stopListening();
    }
    handleStopAnySpeakingAudio();
    resetFollowUpAnswerConversion();
    void startFollowUpListening();
  }, [
    isListening,
    stopListening,
    handleStopAnySpeakingAudio,
    resetFollowUpAnswerConversion,
    startFollowUpListening,
  ]);

  const handleFallbackFollowUpAnswerChange = useCallback(
    (value: string) => {
      setFollowUpTranscript(value);
      if (followUpAnswerConversion || followUpAnswerConversionError) {
        resetFollowUpAnswerConversion();
      }
    },
    [
      setFollowUpTranscript,
      followUpAnswerConversion,
      followUpAnswerConversionError,
      resetFollowUpAnswerConversion,
    ]
  );

  const handleTryAgainFollowUpAnswer = useCallback(() => {
    cancelFollowUpListening();
    clearFollowUpTranscript();
    resetFollowUpAnswerConversion();
    if (speakingSource === 'follow-up') {
      handleStopAnySpeakingAudio();
    }
  }, [
    cancelFollowUpListening,
    clearFollowUpTranscript,
    resetFollowUpAnswerConversion,
    speakingSource,
    handleStopAnySpeakingAudio,
  ]);

  const handleConvertFollowUpAnswer = useCallback(async () => {
    const trimmed = followUpAnswerTranscript.trim();
    if (!trimmed || isFollowUpListening || isConvertingFollowUpAnswer) {
      return;
    }

    if (answerConversionAbortRef.current) {
      answerConversionAbortRef.current.abort();
    }
    const controller = new AbortController();
    answerConversionAbortRef.current = controller;

    if (speakingSource === 'follow-up') {
      handleStopAnySpeakingAudio();
    }
    setIsConvertingFollowUpAnswer(true);
    setFollowUpAnswerConversionError(null);
    setFollowUpAnswerConversion(null);

    try {
      const response = await fetch('/api/express-english', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: trimmed,
          language: activeLanguage.id,
          topic: activeTopic.id,
        }),
        signal: controller.signal,
      });

      const parsed = await readApiJsonResponse<Partial<EnglishConversionResult>>(
        response,
        'Answer conversion'
      );

      if (!parsed.ok) {
        setFollowUpAnswerConversionError(parsed.error);
        return;
      }

      const data = parsed.data;

      if (
        typeof data.isUnclear !== 'boolean' ||
        typeof data.englishExpression !== 'string'
      ) {
        setFollowUpAnswerConversionError(
          'Received an incomplete answer conversion response from the server. Please try again.'
        );
        return;
      }

      setFollowUpAnswerConversion({
        isUnclear: data.isUnclear,
        englishExpression: data.englishExpression,
        explanation: typeof data.explanation === 'string' ? data.explanation : '',
      });
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        return;
      }
      setFollowUpAnswerConversionError(
        'Could not reach the server to convert your answer. Please check your connection and try again.'
      );
    } finally {
      if (answerConversionAbortRef.current === controller) {
        answerConversionAbortRef.current = null;
        setIsConvertingFollowUpAnswer(false);
      }
    }
  }, [
    followUpAnswerTranscript,
    isFollowUpListening,
    isConvertingFollowUpAnswer,
    speakingSource,
    handleStopAnySpeakingAudio,
    activeLanguage.id,
    activeTopic.id,
  ]);

  const handleGenerateAnotherQuestion = useCallback(() => {
    if (
      !conversionResult ||
      conversionResult.isUnclear ||
      !conversionResult.englishExpression.trim() ||
      !transcript.trim() ||
      isFetchingFollowUp
    ) {
      return;
    }

    cancelFollowUpListening();
    if (speakingSource === 'follow-up') {
      handleStopAnySpeakingAudio();
    }

    const nextQuestions =
      followUpQuestion && !previousQuestions.includes(followUpQuestion)
        ? [...previousQuestions, followUpQuestion]
        : previousQuestions;

    const trimmedAnswer = followUpAnswerTranscript.trim();
    const convertedEnglishAnswer =
      followUpAnswerConversion &&
      !followUpAnswerConversion.isUnclear &&
      followUpAnswerConversion.englishExpression.trim()
        ? followUpAnswerConversion.englishExpression.trim()
        : undefined;

    const nextAnswers =
      followUpQuestion && trimmedAnswer
        ? [
            ...previousAnswers,
            {
              question: followUpQuestion,
              answer: trimmedAnswer,
              ...(convertedEnglishAnswer
                ? { englishAnswer: convertedEnglishAnswer }
                : {}),
            },
          ]
        : previousAnswers;

    setPreviousQuestions(nextQuestions);
    setPreviousAnswers(nextAnswers);
    clearFollowUpTranscript();
    resetFollowUpAnswerConversion();

    void fetchFollowUpQuestion({
      originalText: transcript.trim(),
      englishText: conversionResult.englishExpression.trim(),
      askedQuestions: nextQuestions,
      recordedAnswers: nextAnswers,
    });
  }, [
    conversionResult,
    transcript,
    isFetchingFollowUp,
    cancelFollowUpListening,
    speakingSource,
    handleStopAnySpeakingAudio,
    followUpQuestion,
    previousQuestions,
    followUpAnswerTranscript,
    followUpAnswerConversion,
    previousAnswers,
    clearFollowUpTranscript,
    resetFollowUpAnswerConversion,
    fetchFollowUpQuestion,
  ]);

  return (
    <div className="space-y-8">
      <StepBreadcrumb
        currentScreen="practice"
        backTarget="topic"
        backLabel="Back to Topic"
        onNavigate={onNavigate}
      />

      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div className="space-y-2 max-w-2xl">
          <p className="text-sm font-medium text-teal-800">
            {activeLanguage.name} ({activeLanguage.speechLocale})
            <span className="mx-2 text-slate-300" aria-hidden="true">
              ·
            </span>
            {activeTopic.title}
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 text-balance">
            Speak out loud to begin
          </h1>
        </div>

        <div className="flex items-center gap-4 text-sm shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('language')}
            className="min-h-[44px] px-2 font-medium text-slate-600 hover:text-teal-800 underline underline-offset-4 decoration-slate-300 hover:decoration-teal-700 transition-colors cursor-pointer whitespace-nowrap"
          >
            Change language
          </button>
          <span className="text-slate-300 select-none" aria-hidden="true">
            /
          </span>
          <button
            type="button"
            onClick={() => onNavigate('topic')}
            className="min-h-[44px] px-2 font-medium text-slate-600 hover:text-teal-800 underline underline-offset-4 decoration-slate-300 hover:decoration-teal-700 transition-colors cursor-pointer whitespace-nowrap"
          >
            Change topic
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <section
          aria-labelledby="speaking-instruction-heading"
          className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 flex flex-col justify-between gap-6"
        >
          <div className="space-y-3">
            <h2
              id="speaking-instruction-heading"
              className="font-display text-lg font-semibold text-slate-900"
            >
              Your speaking prompt
            </h2>
            <p className="text-base text-slate-700 leading-relaxed">
              {activeTopic.speakingInstruction}
            </p>
            <p className="text-sm text-slate-500 leading-relaxed">
              {activeLanguage.practiceNote}
            </p>
          </div>

          <div className="pt-4 border-t border-slate-100">
            <p className="text-xs font-medium text-slate-500 mb-1">
              Suggested starting point
            </p>
            <p className="text-sm text-slate-700 leading-relaxed">
              {activeTopic.exampleStarter}
            </p>
          </div>

          <div className="pt-2 border-t border-slate-100">
            <MicrophoneControl
              languageName={activeLanguage.name}
              speechLocale={activeLanguage.speechLocale}
              isSupported={isSupported}
              isRequestingPermission={isRequestingPermission}
              isListening={isListening}
              hasTranscript={Boolean(transcript.trim())}
              error={error}
              onStart={handleStartRecording}
              onStop={stopListening}
            />
          </div>
        </section>

        <div className="lg:col-span-7 flex flex-col gap-6">
          <TranscriptPanel
            languageName={activeLanguage.name}
            speechLocale={activeLanguage.speechLocale}
            topicTitle={activeTopic.title}
            isSupported={isSupported}
            isListening={isListening}
            isConverting={isConverting}
            transcript={transcript}
            interimTranscript={interimTranscript}
            onClear={handleClearAll}
            onFallbackChange={handleFallbackTextChange}
            onConvert={() => void handleConvertToEnglish()}
          />

          <EnglishExpressionPanel
            languageId={activeLanguage.id}
            isConverting={isConverting}
            conversionError={conversionError}
            result={conversionResult}
            isSpeaking={isSpeaking && speakingSource === 'main'}
            isSpeechSynthesisSupported={isSpeechSynthesisSupported}
            speechError={speakingSource === 'main' ? speechError : null}
            onListen={handleListenMainEnglish}
            onStopListeningAudio={handleStopAnySpeakingAudio}
            onTryAgain={handleClearAll}
          />

          {canRequestFeedback && (
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 px-1">
              <p className="text-xs sm:text-sm text-slate-500">
                Want to review grammar, clarity, and phrasing?
              </p>
              <ActionButton
                onClick={() => void handleGetSpeakingFeedback()}
                disabled={isFetchingFeedback}
                className="self-start sm:self-auto"
              >
                {isFetchingFeedback ? (
                  <>
                    <Loader2
                      className="w-4 h-4 animate-spin"
                      aria-hidden="true"
                    />
                    <span>Getting Feedback…</span>
                  </>
                ) : (
                  <>
                    <MessageSquareText className="w-4 h-4" aria-hidden="true" />
                    <span>Get Speaking Feedback</span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </>
                )}
              </ActionButton>
            </div>
          )}

          <SpeakingFeedbackPanel
            isLoading={isFetchingFeedback}
            error={feedbackError}
            feedback={feedbackResult}
            onPractiseAgain={handlePractiseAgain}
          />

          <FollowUpQuestionPanel
            languageId={activeLanguage.id}
            languageName={activeLanguage.name}
            speechLocale={activeLanguage.speechLocale}
            isLoading={isFetchingFollowUp}
            error={followUpError}
            question={followUpQuestion}
            isSpeechSupported={isFollowUpSpeechSupported}
            isRequestingPermission={isFollowUpRequestingPermission}
            isListening={isFollowUpListening}
            isMainListening={isListening || isRequestingPermission}
            answerTranscript={followUpAnswerTranscript}
            answerInterimTranscript={followUpAnswerInterimTranscript}
            answerError={followUpAnswerError}
            isConvertingAnswer={isConvertingFollowUpAnswer}
            answerConversionError={followUpAnswerConversionError}
            answerConversionResult={followUpAnswerConversion}
            isSpeakingAnswerAudio={isSpeaking && speakingSource === 'follow-up'}
            isSpeechSynthesisSupported={isSpeechSynthesisSupported}
            speechError={speakingSource === 'follow-up' ? speechError : null}
            onAnswerStart={handleStartFollowUpAnswer}
            onAnswerStop={stopFollowUpListening}
            onTryAgainAnswer={handleTryAgainFollowUpAnswer}
            onFallbackAnswerChange={handleFallbackFollowUpAnswerChange}
            onConvertAnswer={() => void handleConvertFollowUpAnswer()}
            onListenAnswerEnglish={handleListenFollowUpAnswerEnglish}
            onStopAnswerAudio={handleStopAnySpeakingAudio}
            onGenerateAnother={handleGenerateAnotherQuestion}
          />
        </div>
      </div>
    </div>
  );
}
