import { ArrowRight, Flame, Globe, Headphones, Mic, Play, Sparkles, Zap } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { ArcadeBadge } from '../../components/ui/ArcadeBadge';
import { ArcadeButton } from '../../components/ui/ArcadeButton';
import { ArcadeCard } from '../../components/ui/ArcadeCard';
import { LanguagePicker } from '../../components/ui/LanguagePicker';
import { MultiTagSelector } from '../../components/ui/MultiTagSelector';
import { FIELD_PRESETS, GOAL_PRESETS, SKILL_LEVELS } from '../../config/constants';
import { useApp } from '../../context/AppContext';
import { authApi } from '../../services/api/authApi';
import type { SkillLevel, SupportedLang } from '../../types';

interface OnboardingPageProps {
  onComplete: () => void;
}

/**
 * Clean, uncluttered Onboarding & 1-Click Live Demo landing view.
 * Multi-select Fields & Goals in Step 2 build a sequenced 5-module Learning Path immediately.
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

  const handleDemo = async () => {
    try {
      setDemoLoading(true);
      const { user } = await authApi.enterDemo(false);
      setSessionUser(user);
      await refreshDashboard(user.id);
      showToast('Welcome to Aarav’s Live Demo! 4/6 track modules mastered.', 'success');
      onComplete();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Demo login failed', 'error');
    } finally {
      setDemoLoading(false);
    }
  };

  const handleStep1 = async (e: FormEvent) => {
    e.preventDefault();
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
        onComplete();
        return;
      }

      if (!name.trim()) {
        showToast('Looks like you’re new here — enter your name to build your track!', 'info');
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
      onComplete();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not create profile', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="mx-auto max-w-6xl px-3 py-6 sm:px-5 sm:py-10">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
        {/* Left Column: Crisp Pitch + Compact Feature Pills + 1-Click Live Demo */}
        <section className="lg:col-span-6 space-y-5">

          <h1 className="font-display text-4xl sm:text-5xl font-extrabold leading-[1.06]">
            Stop doomscrolling.
            <br />
            <span className="inline-block bg-[#FFE866] px-2 border-2 border-[#111] shadow-[3px_3px_0_#111] mt-1">
              Master a real skill
            </span>{' '}
            step by step.
          </h1>

          <p className="text-base text-[#333] max-w-lg leading-relaxed">
            Keep your streak alive with a <strong>Daily Spark</strong>, and explore structured{' '}
            <strong>Learning Paths</strong>—with <strong>60s visual simulators</strong>,{' '}
            <strong>Bulbul voice narration</strong>, <strong>8 Indian languages</strong>, and{' '}
            <strong>Voice Teach-Back</strong> mastery seals.
          </p>

          {/* Compact Single-Row Feature Pills */}
          <div className="flex flex-wrap gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-xl border-2 border-[#111] bg-[#FFE866] px-3 py-1.5 font-mono text-xs font-bold shadow-[2px_2px_0_#111]">
              <Flame className="h-3.5 w-3.5 text-[#FF6B4A] fill-[#FF6B4A]" /> Daily Spark Streak
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-xl border-2 border-[#111] bg-white px-3 py-1.5 font-mono text-xs font-bold shadow-[2px_2px_0_#111]">
              <Headphones className="h-3.5 w-3.5 text-[#6D28D9]" /> Voice Deep Dive
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-xl border-2 border-[#111] bg-white px-3 py-1.5 font-mono text-xs font-bold shadow-[2px_2px_0_#111]">
              <Globe className="h-3.5 w-3.5 text-[#047857]" /> 8 Languages
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-xl border-2 border-[#111] bg-white px-3 py-1.5 font-mono text-xs font-bold shadow-[2px_2px_0_#111]">
              <Mic className="h-3.5 w-3.5 text-[#FF6B4A]" /> Voice Teach-Back
            </span>
          </div>

          {/* 1-Click Live Demo Card */}
          <ArcadeCard tone="yellow" className="space-y-3">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <ArcadeBadge tone="ink">⚡ Instant Guest Mode</ArcadeBadge>
              <span className="font-mono text-xs font-bold">🔥 6-Day Streak · 3 Tracks · 420 XP</span>
            </div>
            <h2 className="font-display text-xl font-extrabold">
              Try 1-Click Live Demo as Aarav
            </h2>
            <p className="text-sm text-[#222]">
              Complete today&apos;s Daily Spark (<strong>Consistent Hashing</strong>) to hit Day 7, or
              switch across 3 System Design Learning Paths.
            </p>
            <ArcadeButton
              variant="coral"
              fullWidth
              onClick={handleDemo}
              disabled={demoLoading}
              className="py-3 text-base"
            >
              <Play className="h-5 w-5 fill-current" />
              {demoLoading ? 'Loading Aarav’s Track...' : 'Launch 1-Click Live Demo'}
            </ArcadeButton>
          </ArcadeCard>
        </section>

        {/* Right Column: Personalized 2-Step Onboarding Form */}
        <section className="lg:col-span-6">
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
                    className="arcade-input w-full px-3.5 py-2.5 text-base"
                  />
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
      </div>
    </main>
  );
}
