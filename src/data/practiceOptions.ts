import type { LanguageOption, NavStep, TopicOption } from '../types/practice';

export const NAV_STEPS: NavStep[] = [
  { id: 'welcome', label: 'Welcome', stepNumber: 1 },
  { id: 'language', label: 'Language', stepNumber: 2 },
  { id: 'topic', label: 'Topic', stepNumber: 3 },
  { id: 'practice', label: 'Practice', stepNumber: 4 },
];

export const LANGUAGE_OPTIONS: LanguageOption[] = [
  {
    id: 'telugu',
    name: 'Telugu',
    nativeLabel: 'తెలుగు',
    speechLocale: 'te-IN',
    roleSummary: 'Think in Telugu · Bridge to English',
    guidance:
      'Start by explaining your ideas naturally in Telugu, then build clarity and confidence in English.',
    practiceNote:
      'Speak naturally in Telugu—focus on expressing the full idea clearly before refining your English phrasing.',
  },
  {
    id: 'hindi',
    name: 'Hindi',
    nativeLabel: 'हिन्दी',
    speechLocale: 'hi-IN',
    roleSummary: 'Think in Hindi · Bridge to English',
    guidance:
      'Organise your thoughts comfortably in Hindi first and practise turning everyday explanations into clear English.',
    practiceNote:
      'Speak comfortably in Hindi—focus on structured points as if explaining to a classmate or interviewer.',
  },
  {
    id: 'english',
    name: 'English',
    nativeLabel: 'English',
    speechLocale: 'en-IN',
    roleSummary: 'Direct English practice',
    guidance:
      'Speak directly in English to build fluency, pacing, and composure for interviews and classroom presentations.',
    practiceNote:
      'Speak at a steady, natural pace in English—do not worry about perfection, focus on completing your thought.',
  },
];

export const TOPIC_OPTIONS: TopicOption[] = [
  {
    id: 'technical-concept',
    title: 'Explain a technical concept',
    contextLabel: 'Labs · Viva · Technical rounds',
    description:
      'Practise breaking down a subject topic you already understand—like an algorithm, circuit, or database idea—into simple spoken steps.',
    speakingInstruction:
      'Tap the microphone button and explain a concept from your coursework in your own words. Imagine a friend asked you how it works and why it matters.',
    exampleStarter: 'Try explaining: How indexing speeds up a database query, or what happens during an HTTP request.',
  },
  {
    id: 'interview-practice',
    title: 'Interview practice',
    contextLabel: 'Campus placements · HR & panel rounds',
    description:
      'Rehearse introducing yourself, walking through a college project, or answering common placement questions without hesitation.',
    speakingInstruction:
      'Tap the microphone button and answer as though you are sitting in a campus interview. Start with a clear introduction or walk through one project you built.',
    exampleStarter: 'Try answering: "Tell me about yourself and one project you are proud of from college."',
  },
  {
    id: 'general-speaking',
    title: 'General speaking practice',
    contextLabel: 'Group discussions · Presentations',
    description:
      'Share your point of view on an everyday campus or career topic to build comfort speaking out loud in front of peers.',
    speakingInstruction:
      'Tap the microphone button and share your thoughts out loud for 30 to 60 seconds. Focus on a clear opening point, one reason, and a short conclusion.',
    exampleStarter: 'Try speaking on: How teamwork in college clubs prepares students for workplace communication.',
  },
];

export const DEFAULT_LANGUAGE_ID = 'telugu' as const;
export const DEFAULT_TOPIC_ID = 'technical-concept' as const;
