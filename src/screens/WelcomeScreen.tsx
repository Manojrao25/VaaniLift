import { ArrowRight, GraduationCap } from 'lucide-react';
import { useState } from 'react';
import { ActionButton } from '../components/ActionButton';

interface WelcomeScreenProps {
  onGetStarted: () => void;
}

const HERO_IMAGE_PATH =
  '/src/assets/images/welcome_campus_practice_1796053232323.jpg';

const PRACTICE_PILLARS = [
  {
    number: '01.',
    title: 'Start in your comfort language',
    description:
      'Think freely in Telugu, Hindi, or English so your subject knowledge comes out clearly first.',
  },
  {
    number: '02.',
    title: 'Practise real college scenarios',
    description:
      'Prepare for viva explanations, placement interviews, and group discussions with focused prompts.',
  },
  {
    number: '03.',
    title: 'Voice-first and unhurried',
    description:
      'Designed around speaking aloud rather than reading passively, on both mobile and desktop.',
  },
];

export function WelcomeScreen({ onGetStarted }: WelcomeScreenProps) {
  const [imageFailed, setImageFailed] = useState(false);

  return (
    <div className="space-y-12 sm:space-y-16">
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
        <div className="lg:col-span-6 flex flex-col justify-center space-y-6 py-2">
          <p className="text-sm font-medium text-teal-800">
            Voice-first English practice · Indian college students
          </p>

          <div className="space-y-4">
            <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight text-slate-900 text-balance leading-[1.12]">
              VaaniLift
            </h1>
            <p className="font-display text-xl sm:text-2xl font-medium text-slate-700 text-balance leading-snug">
              Speak in Your Language. Grow in English.
            </p>
          </div>

          <p className="text-base text-slate-600 leading-relaxed max-w-xl">
            You already understand your subjects. VaaniLift helps you bridge the gap
            between understanding concepts and expressing them clearly in English during
            interviews, group discussions, and classroom presentations.
          </p>

          <div className="pt-2 flex flex-wrap items-center gap-4">
            <ActionButton size="lg" onClick={onGetStarted}>
              <span>Get Started</span>
              <ArrowRight className="w-5 h-5" aria-hidden="true" />
            </ActionButton>
            <span className="text-sm text-slate-500">
              Telugu · Hindi · English
            </span>
          </div>
        </div>

        <div className="lg:col-span-6 flex">
          <div className="relative w-full min-h-[260px] sm:min-h-[340px] lg:min-h-[380px] rounded-2xl overflow-hidden border border-slate-200 bg-slate-100">
            {!imageFailed ? (
              <img
                src={HERO_IMAGE_PATH}
                alt="An Indian college student presenting confidently to classmates in a sunlit university study space"
                referrerPolicy="no-referrer"
                onError={() => setImageFailed(true)}
                className="w-full h-full lg:h-full object-cover object-center"
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center bg-gradient-to-br from-slate-100 to-teal-50">
                <div className="w-12 h-12 rounded-xl bg-teal-700 text-white flex items-center justify-center mb-4">
                  <GraduationCap className="w-6 h-6" aria-hidden="true" />
                </div>
                <p className="font-display text-lg font-semibold text-slate-900">
                  VaaniLift Campus Practice
                </p>
                <p className="text-sm text-slate-600 mt-1 max-w-xs">
                  Speak in Your Language. Grow in English.
                </p>
              </div>
            )}
          </div>
        </div>
      </section>

      <section
        aria-label="How VaaniLift supports your practice"
        className="pt-8 border-t border-slate-200 grid grid-cols-1 md:grid-cols-3 gap-8"
      >
        {PRACTICE_PILLARS.map((pillar) => (
          <div key={pillar.number} className="space-y-2">
            <h2 className="font-display text-base font-semibold text-slate-900">
              <span className="text-teal-700 tabular-nums mr-2">
                {pillar.number}
              </span>
              {pillar.title}
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              {pillar.description}
            </p>
          </div>
        ))}
      </section>
    </div>
  );
}
