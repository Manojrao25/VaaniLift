export type ScreenId = 'welcome' | 'language' | 'topic' | 'practice';

export type LanguageId = 'telugu' | 'hindi' | 'english';

export type SpeechLocale = 'te-IN' | 'hi-IN' | 'en-IN';

export type TopicId =
  | 'technical-concept'
  | 'interview-practice'
  | 'general-speaking';

export interface LanguageOption {
  id: LanguageId;
  name: string;
  nativeLabel: string;
  speechLocale: SpeechLocale;
  roleSummary: string;
  guidance: string;
  practiceNote: string;
}

export interface TopicOption {
  id: TopicId;
  title: string;
  contextLabel: string;
  description: string;
  speakingInstruction: string;
  exampleStarter: string;
}

export interface NavStep {
  id: ScreenId;
  label: string;
  stepNumber: number;
}

export interface EnglishConversionResult {
  isUnclear: boolean;
  englishExpression: string;
  explanation: string;
}

export interface GrammarCorrectionItem {
  originalSentence: string;
  correctedSentence: string;
  explanation: string;
}

export interface SpeakingFeedbackResult {
  grammarSummary: string;
  grammarCorrections: GrammarCorrectionItem[];
  contentAccuracy: string;
  clarity: string;
  contentImprovement: string;
  betterExpression: string;
  improvementTip: string;
}

export interface FollowUpQuestionExchange {
  question: string;
  answer: string;
  englishAnswer?: string;
}

export interface FollowUpQuestionResult {
  question: string;
}


