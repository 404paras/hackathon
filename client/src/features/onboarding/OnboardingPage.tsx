import { ArrowRight, Play, Search, Sparkles, Zap } from 'lucide-react';
import { useRef, useState, type FormEvent } from 'react';
import { ArcadeBadge } from '../../components/ui/ArcadeBadge';
import { ArcadeButton } from '../../components/ui/ArcadeButton';
import { ArcadeCard } from '../../components/ui/ArcadeCard';
import { BrandIcon } from '../../components/ui/BrandIcon';
import { LanguagePicker } from '../../components/ui/LanguagePicker';
import { MultiTagSelector } from '../../components/ui/MultiTagSelector';
import { FIELD_PRESETS, GOAL_PRESETS, SKILL_LEVELS } from '../../config/constants';
import { useApp } from '../../context/AppContext';
import { authApi } from '../../services/api/authApi';
import type { SkillLevel, SupportedLang } from '../../types';

interface OnboardingPageProps {
  /** `topic` is whatever the visitor typed into "Learn anything…"; open it instead of Home. */
  onComplete: (topic?: string) => void;
}

const MOVES = [
  { n: 1, name: 'Brief', tone: 'bg-[#FFE866]', text: 'One analogy and a live diagram. Trace an example through each step.', time: '60 seconds' },
  { n: 2, name: 'Study', tone: 'bg-[#A7F3D0]', text: 'A real deep dive: worked examples, quick checks, no fluff.', time: '5–8 minutes' },
  { n: 3, name: 'Play', tone: 'bg-[#DDD6FE]', text: 'Five arcade mini-games lock it in before you forget.', time: 'Optional · fun' },
  { n: 4, name: 'Prove', tone: 'bg-[#FFE1D9]', text: 'Pass the quiz, say it out loud, earn a rubber-stamp seal.', time: 'Collect them all' },
] as const;

const LANGS = [
  ['English', 'EN'],
  ['हिन्दी', 'Hindi'],
  ['தமிழ்', 'Tamil'],
  ['বাংলা', 'Bengali'],
  ['తెలుగు', 'Telugu'],
  ['मराठी', 'Marathi'],
  ['ಕನ್ನಡ', 'Kannada'],
  ['Hinglish', 'Mix'],
] as const;

/**
 * Landing page ("Poster"): big headline, one clear choice (instant demo or build your own track),
 * the four-move loop, and the supported languages.
 */
export function OnboardingPage({ onComplete }: OnboardingPageProps) {
  const { setSessionUser, refreshDashboard, showToast } = useApp();

  const [step, setStep] = useState<1 | 2>(1);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [fields, setFields] = useState<string[]>([FIELD_PRESETS[0]]);
  const [level, setLevel] = useState<SkillLevel>('intermediate');
  const [goals, setGoals] = useState<string[]>([GOAL_PRESETS[0]]);
  const [preferredLang, setPreferredLang] = useState<SupportedLang>('en-IN');
  const [checkingEmail, setCheckingEmail] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [demoLoading, setDemoLoading] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [topic, setTopic] = useState('');
  const [nameError, setNameError] = useState('');
  const [onboardError, setOnboardError] = useState('');
  const formRef = useRef<HTMLDivElement>(null);

  const openForm = () => {
    setShowForm(true);
    window.setTimeout(() => formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50);
  };

  const finish = () => onComplete(topic.trim() || undefined);

  const handleDemo = async () => {
    try {
      setDemoLoading(true);
      const { user } = await authApi.enterDemo(false);
      setSessionUser(user);
      await refreshDashboard(user.id);
      showToast('Welcome to Aarav’s Live Demo! 4/6 track modules mastered.', 'success');
      finish();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Demo login failed', 'error');
    } finally {
      setDemoLoading(false);
    }
  };

  const handleStep1 = async (e: FormEvent) => {
    e.preventDefault();
    setNameError('');
    const cleanEmail = email.trim();
    if (!cleanEmail) {
      showToast('Enter your email to continue.', 'error');
      return;
    }

    try {
      setCheckingEmail(true);
      const { found, user } = await authApi.loginByEmail(cleanEmail);
      if (found && user) {
        setSessionUser(user);
        await refreshDashboard(user.id);
        showToast(`Welcome back, ${user.name}! Your track & streak are restored.`, 'success');
        finish();
        return;
      }

      if (!name.trim()) {
        setNameError('Looks like you’re new here — enter your name to build your track.');
        document.getElementById('onb-name')?.focus();
        return;
      }
      setStep(2);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not check account', 'error');
    } finally {
      setCheckingEmail(false);
    }
  };

  const handleOnboard = async (e: FormEvent) => {
    e.preventDefault();
    try {
      setOnboardError('');
      setSubmitting(true);
      const cleanFields = fields.length > 0 ? fields : [FIELD_PRESETS[0]];
      const cleanGoals = goals.length > 0 ? goals : [GOAL_PRESETS[0]];

      const { user } = await authApi.onboard({
        name: name.trim(),
        email: email.trim(),
        fieldsOfStudy: cleanFields,
        fieldOfStudy: cleanFields.join(', '),
        level,
        goals: cleanGoals,
        goal: cleanGoals.join(' · '),
        preferredLang,
      });
      setSessionUser(user);
      await refreshDashboard(user.id);
      showToast(`Your personalized Learning Path is ready, ${user.name}!`, 'success');
      finish();
    } catch (err) {
      setOnboardError(err instanceof Error ? err.message : 'Could not create profile');
    } finally {
      setSubmitting(false);
    }
  };

  const startOwn = (
    <div className="flex flex-col gap-2 sm:flex-row">
      <ArcadeButton
        variant="coral"
        onClick={handleDemo}
        disabled={demoLoading}
        className="flex-1 py-3 text-base"
      >
        <Play className="h-5 w-5 fill-current" />
        {demoLoading ? 'Loading Aarav’s Track...' : 'Try the full demo as Aarav'}
      </ArcadeButton>
      <ArcadeButton variant="white" onClick={openForm} className="flex-1 py-3 text-base">
        <Sparkles className="h-4 w-4" />
        Start my own path
      </ArcadeButton>
    </div>
  );

  return (
    <main className="mx-auto max-w-5xl px-3 pb-10 pt-8 sm:px-5 sm:pt-12">
      {/* Hero */}
      <section className="mx-auto flex max-w-3xl flex-col items-center text-center">
        <BrandIcon size="lg" className="mb-4 !h-16 !w-16" />
        <h1 className="font-display text-5xl font-extrabold leading-[0.95] tracking-tight sm:text-7xl">
          Stop
          <br />
          doomscrolling.
          <br />
          <span className="mt-2 inline-block -rotate-1 border-[3px] border-[#111] bg-[#FFE866] px-3 shadow-[6px_6px_0_#111]">
            Learn it.
          </span>
        </h1>
        <p className="mt-5 max-w-xl text-base leading-relaxed text-[#333] sm:text-lg">
          Real skills in 60-second visual lessons you can <b>trace, play and prove</b> — in 8 Indian
          languages, with a voice that reads along.
        </p>
        <div id="start" className="mt-6 w-full max-w-xl scroll-mt-20 space-y-3">
          {startOwn}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (topic.trim()) openForm();
            }}
            className="flex gap-2 rounded-2xl border-2 border-[#111] bg-white p-1.5"
          >
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#555]" />
              <input
                type="text"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                aria-label="Learn anything"
                placeholder="Learn anything… e.g. Raft"
                className="w-full rounded-xl bg-[#FFFDF5] py-2.5 pl-9 pr-3 text-sm font-medium outline-none focus:ring-2 focus:ring-[#111]"
              />
            </div>
            <ArcadeButton type="submit" variant="ink" className="shrink-0 !py-2.5">
              Go <ArrowRight className="h-4 w-4" />
            </ArcadeButton>
          </form>
          <p className="font-mono text-xs font-bold text-[#555]">
            🔥 Meet Aarav: 6-day streak · 4 stamps · try his track
          </p>
        </div>
      </section>

      {/* Sign-in / build-your-path form (opens in place) */}
        {showForm && (
          <section ref={formRef} className="scroll-mt-20 mx-auto w-full max-w-xl">
          <ArcadeCard tone="white">
            <div className="flex items-center justify-between gap-2 mb-5">
              <div>
                <ArcadeBadge tone="lavender">Step {step} of 2</ArcadeBadge>
                <h2 className="mt-2 font-display text-2xl font-extrabold">
                  {step === 1 ? 'Create Your Study Pass' : 'Build Your Learning Path'}
                </h2>
              </div>
              <Sparkles className="h-7 w-7 text-[#FF6B4A] shrink-0" />
            </div>

            {step === 1 ? (
              <form onSubmit={(e) => void handleStep1(e)} className="space-y-4">
                <div>
                  <label className="block font-display text-sm font-bold mb-1.5" htmlFor="onb-email">
                    Email (returning learners sign straight in)
                  </label>
                  <input
                    id="onb-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="arcade-input w-full px-3.5 py-2.5 text-base"
                  />
                </div>

                <div>
                  <label className="block font-display text-sm font-bold mb-1.5" htmlFor="onb-name">
                    Name <span className="font-normal text-xs text-[#555]">(only needed if you’re new)</span>
                  </label>
                  <input
                    id="onb-name"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g., Priya, Rohan, Ananya"
                    aria-invalid={!!nameError}
                    aria-describedby={nameError ? 'onb-name-err' : undefined}
                    className="arcade-input w-full px-3.5 py-2.5 text-base"
                  />
                  {nameError && (
                    <p id="onb-name-err" role="alert" className="mt-1.5 text-xs font-bold text-[#B42318]">
                      {nameError}
                    </p>
                  )}
                </div>

                <ArcadeButton
                  type="submit"
                  variant="ink"
                  fullWidth
                  disabled={checkingEmail}
                  className="mt-2 py-3 text-base"
                >
                  {checkingEmail ? 'Checking Study Pass...' : 'Sign In / Continue'}
                  <ArrowRight className="h-4 w-4" />
                </ArcadeButton>
              </form>
            ) : (
              <form onSubmit={handleOnboard} className="space-y-4">
                <MultiTagSelector
                  label="Fields of Study or Curiosity"
                  selected={fields}
                  presets={FIELD_PRESETS}
                  maxSelected={3}
                  placeholder="Type anything — e.g., MATH, Astrophysics, Guitar..."
                  accentTone="yellow"
                  onChange={setFields}
                />

                <div>
                  <span className="block font-display text-sm font-bold mb-1.5">Current Level</span>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    {SKILL_LEVELS.map((item) => (
                      <button
                        key={item.value}
                        type="button"
                        onClick={() => setLevel(item.value)}
                        className={`rounded-xl border-2 border-[#111] p-2.5 text-left cursor-pointer transition ${
                          level === item.value
                            ? 'bg-[#A7F3D0] shadow-[2px_2px_0_#111]'
                            : 'bg-white hover:bg-[#FFFDF5]'
                        }`}
                      >
                        <div className="font-display text-sm font-bold">{item.label}</div>
                        <div className="text-[11px] text-[#444] leading-tight mt-0.5">{item.desc}</div>
                      </button>
                    ))}
                  </div>
                </div>

                <MultiTagSelector
                  label="Main Goals"
                  selected={goals}
                  presets={GOAL_PRESETS}
                  maxSelected={2}
                  placeholder="Add custom goal..."
                  accentTone="lavender"
                  onChange={setGoals}
                />

                <div>
                  <span className="block font-display text-sm font-bold mb-1.5">
                    Comfort Language
                  </span>
                  <LanguagePicker
                    value={preferredLang}
                    onChange={setPreferredLang}
                    fullWidth
                    align="left"
                    direction="up"
                  />
                </div>

                {onboardError && (
                  <div role="alert" className="rounded-xl border-2 border-[#111] bg-[#FFE1D9] p-3 text-sm font-bold">
                    {onboardError}
                    <div className="mt-1 text-xs font-medium text-[#444]">
                      Path generation can take a moment. Press the button again to retry, or{' '}
                      <button type="button" onClick={() => void handleDemo()} className="font-extrabold underline">
                        try the demo
                      </button>
                      .
                    </div>
                  </div>
                )}

                <div className="flex flex-col-reverse sm:flex-row gap-2.5 pt-2">
                  <ArcadeButton type="button" variant="white" onClick={() => setStep(1)}>
                    Back
                  </ArcadeButton>
                  <ArcadeButton
                    type="submit"
                    variant="coral"
                    fullWidth
                    disabled={submitting}
                    className="py-3 text-base"
                  >
                    <Zap className="h-4 w-4 fill-current" />
                    {submitting ? 'Building Your Learning Path...' : 'Generate My Learning Path'}
                  </ArcadeButton>
                </div>
              </form>
            )}
          </ArcadeCard>
          </section>
        )}

      {/* One topic, four moves */}
      <section className="mt-14" aria-label="How it works">
        <h2 className="font-display text-3xl font-extrabold leading-tight sm:text-4xl">One topic. Four moves.</h2>
        <p className="mb-7 mt-1 max-w-lg text-[#444]">Every topic follows the same loop, so you always know what&apos;s next.</p>
        <ol className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {MOVES.map((m) => (
            <li
              key={m.name}
              className={`relative rounded-2xl border-[2.5px] border-[#111] p-4 pt-5 shadow-[4px_4px_0_#111] ${m.tone}`}
            >
              <span className="absolute -top-4 left-3.5 flex h-8 w-8 items-center justify-center rounded-full border-2 border-[#111] bg-[#111] font-display text-sm font-extrabold text-[#FFE866]">
                {m.n}
              </span>
              <h3 className="font-display text-2xl font-extrabold">{m.name}</h3>
              <p className="mt-1 text-sm text-[#222]">{m.text}</p>
              <div className="mt-3 font-mono text-[11px] font-extrabold uppercase text-[#444]">{m.time}</div>
            </li>
          ))}
        </ol>
      </section>

      {/* Languages */}
      <section className="mt-14" aria-label="Languages">
        <h2 className="font-display text-3xl font-extrabold leading-tight sm:text-4xl">
          Learn in the language you think in.
        </h2>
        <p className="mb-5 mt-1 max-w-lg text-[#444]">Every lesson, quiz and narration switches with one tap.</p>
        <ul className="flex flex-wrap gap-2.5">
          {LANGS.map(([label, code]) => (
            <li
              key={code}
              className="flex flex-col rounded-2xl border-[2.5px] border-[#111] bg-white px-3.5 py-2 shadow-[3px_3px_0_#111]"
            >
              <span className="font-display text-xl font-extrabold">{label}</span>
              <small className="font-mono text-[10px] font-bold uppercase text-[#555]">{code}</small>
            </li>
          ))}
        </ul>
      </section>

      {/* Final CTA */}
      <section className="mt-14 rounded-3xl border-[3px] border-[#111] bg-[#FFE866] p-6 text-center shadow-[7px_7px_0_#111] sm:p-8">
        <h2 className="font-display text-3xl font-extrabold sm:text-5xl">Ready for your first stamp?</h2>
        <p className="mb-4 mt-1 text-[#444]">Takes 60 seconds. No signup for the demo.</p>
        <div className="mx-auto max-w-xl">{startOwn}</div>
      </section>
    </main>
  );
}
