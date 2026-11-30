import { useState } from 'react';
import { Header } from './components/Header';
import {
  DEFAULT_LANGUAGE_ID,
  DEFAULT_TOPIC_ID,
} from './data/practiceOptions';
import { LanguageSelectionScreen } from './screens/LanguageSelectionScreen';
import { SpeakingPracticeScreen } from './screens/SpeakingPracticeScreen';
import { TopicSelectionScreen } from './screens/TopicSelectionScreen';
import { WelcomeScreen } from './screens/WelcomeScreen';
import type { LanguageId, ScreenId, TopicId } from './types/practice';

export default function App() {
  const [currentScreen, setCurrentScreen] = useState<ScreenId>('welcome');
  const [selectedLanguage, setSelectedLanguage] =
    useState<LanguageId>(DEFAULT_LANGUAGE_ID);
  const [selectedTopic, setSelectedTopic] =
    useState<TopicId>(DEFAULT_TOPIC_ID);

  const handleNavigate = (screen: ScreenId) => {
    setCurrentScreen(screen);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectLanguage = (language: LanguageId) => {
    setSelectedLanguage(language);
  };

  const handleSelectTopic = (topic: TopicId) => {
    setSelectedTopic(topic);
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <Header currentScreen={currentScreen} onNavigate={handleNavigate} />

      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
        {currentScreen === 'welcome' && (
          <WelcomeScreen onGetStarted={() => handleNavigate('language')} />
        )}

        {currentScreen === 'language' && (
          <LanguageSelectionScreen
            selectedLanguage={selectedLanguage}
            onSelectLanguage={handleSelectLanguage}
            onContinue={() => handleNavigate('topic')}
            onNavigate={handleNavigate}
          />
        )}

        {currentScreen === 'topic' && (
          <TopicSelectionScreen
            selectedLanguage={selectedLanguage}
            selectedTopic={selectedTopic}
            onSelectTopic={handleSelectTopic}
            onContinue={() => handleNavigate('practice')}
            onNavigate={handleNavigate}
          />
        )}

        {currentScreen === 'practice' && (
          <SpeakingPracticeScreen
            selectedLanguage={selectedLanguage}
            selectedTopic={selectedTopic}
            onNavigate={handleNavigate}
          />
        )}
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs text-slate-500">
          <p>VaaniLift · Speak in Your Language. Grow in English.</p>
          <p>Telugu · Hindi · English</p>
        </div>
      </footer>
    </div>
  );
}
