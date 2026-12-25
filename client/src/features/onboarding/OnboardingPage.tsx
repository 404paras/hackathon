import { ArrowRight, BookOpen, Globe, Headphones, Mic, Play, Sparkles, Zap } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { ArcadeBadge } from '../../components/ui/ArcadeBadge';
import { ArcadeButton } from '../../components/ui/ArcadeButton';
import { ArcadeCard } from '../../components/ui/ArcadeCard';
import { LanguagePicker } from '../../components/ui/LanguagePicker';
import { FIELD_PRESETS, GOAL_PRESETS, SKILL_LEVELS } from '../../config/constants';
import { useApp } from '../../context/AppContext';
import { authApi } from '../../services/api/authApi';
import type { SkillLevel, SupportedLang } from '../../types';

interface OnboardingPageProps {
  onComplete: () => void;
}

/**
 * Responsive Onboarding & 1-Click Live Demo landing view.
 * Stacks cleanly on phones & tablets; splits into Hero + Form on desktop (lg:grid-cols-12).
 */
export function OnboardingPage({ onComplete }: OnboardingPageProps) {
  const { setSessionUser, refreshDashboard, showToast } = useApp();

  const [step, setStep] = useState<1 | 2>(1);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [fieldOfStudy, setFieldOfStudy] = useState(FIELD_PRESETS[0]);
  const [level, setLevel] = useState<SkillLevel>('intermediate');
  const [goal, setGoal] = useState(GOAL_PRESETS[0]);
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
      showToast('Welcome to Aarav’s Live Demo! 6-day streak & 420 XP ready.', 'success');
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
        showToast(`Welcome back, ${user.name}! Your preferences & streak are restored.`, 'success');
        onComplete();
        return;
      }

      if (!name.trim()) {
        showToast('Looks like you’re new here — enter your name to create your Study Pass!', 'info');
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
      const { user } = await authApi.onboard({
        name: name.trim(),
        email: email.trim(),
        fieldOfStudy: fieldOfStudy.trim() || FIELD_PRESETS[0],
        level,
        goal: goal.trim() || GOAL_PRESETS[0],
        preferredLang,
      });
      setSessionUser(user);
      await refreshDashboard(user.id);
      showToast(`Let’s spark your learning streak, ${user.name}!`, 'success');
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
        {/* Left Column: Hero Pitch + 1-Click Live Demo */}
        <section className="lg:col-span-6 space-y-5">
          <div className="flex flex-wrap gap-2">
            <ArcadeBadge tone="ink">★ Sarvam Hackathon · Resolution 04</ArcadeBadge>
            <ArcadeBadge tone="mint">Learn Anything in 60s</ArcadeBadge>
          </div>

          <h1 className="font-display text-4xl sm:text-5xl font-extrabold leading-[1.05]">
            Stop doomscrolling.
            <br />
            <span className="inline-block bg-[#FFE866] px-2 border-2 border-[#111] shadow-[3px_3px_0_#111] mt-1">
              Spark a new skill
            </span>{' '}
            every day.
          </h1>

          <p className="text-base sm:text-lg text-[#333] max-w-xl">
            Get a personalized <strong>60-Second Visual Brief</strong> with interactive diagrams,
            Sarvam <strong>Audio Sparks</strong>, instant <strong>Indian language switching</strong>,
            and a <strong>Voice Feynman Mastery Quiz</strong> where you teach it back in English or Hinglish.
          </p>

          {/* 1-Click Live Demo Card */}
          <ArcadeCard tone="yellow" className="space-y-3">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <ArcadeBadge tone="ink">⚡ Instant Judge / Guest Mode</ArcadeBadge>
              <span className="font-mono text-xs font-bold">6-Day Streak · 420 XP · 4 Stamps</span>
            </div>
            <h2 className="font-display text-xl sm:text-2xl font-extrabold">
              Try 1-Click Live Demo as Aarav
            </h2>
            <p className="text-sm text-[#222]">
              Jump straight into a pre-seeded System Design skill map with{' '}
              <strong>Consistent Hashing</strong> ready to explore—or type any topic you want!
            </p>
            <ArcadeButton
              variant="coral"
              fullWidth
              onClick={handleDemo}
              disabled={demoLoading}
              className="py-3 text-base"
            >
              <Play className="h-5 w-5 fill-current" />
              {demoLoading ? 'Loading Aarav’s Arcade...' : 'Launch 1-Click Live Demo'}
            </ArcadeButton>
          </ArcadeCard>

          {/* Feature Sticker Grid */}
          <div className="grid grid-cols-2 gap-3">
            <ArcadeCard compact tone="white" className="flex items-start gap-2.5">
              <BookOpen className="h-5 w-5 shrink-0 text-[#FF6B4A] mt-0.5" />
              <div>
                <div className="font-display text-sm font-bold">60s Visual Brief</div>
                <div className="text-xs text-[#555]">Analogy + interactive diagram</div>
              </div>
            </ArcadeCard>
            <ArcadeCard compact tone="white" className="flex items-start gap-2.5">
              <Headphones className="h-5 w-5 shrink-0 text-[#6D28D9] mt-0.5" />
              <div>
                <div className="font-display text-sm font-bold">Bulbul Audio</div>
                <div className="text-xs text-[#555]">Crisp Indian-accent MP3</div>
              </div>
            </ArcadeCard>
            <ArcadeCard compact tone="white" className="flex items-start gap-2.5">
              <Globe className="h-5 w-5 shrink-0 text-[#047857] mt-0.5" />
              <div>
                <div className="font-display text-sm font-bold">8 Comfort Languages</div>
                <div className="text-xs text-[#555]">Hinglish, Hindi, Tamil & more</div>
              </div>
            </ArcadeCard>
            <ArcadeCard compact tone="white" className="flex items-start gap-2.5">
              <Mic className="h-5 w-5 shrink-0 text-[#FF6B4A] mt-0.5" />
              <div>
                <div className="font-display text-sm font-bold">Voice Teach-Back</div>
                <div className="text-xs text-[#555]">Saaras v4 AI Feynman grading</div>
              </div>
            </ArcadeCard>
          </div>
        </section>

        {/* Right Column: Personalized 2-Step Onboarding Form */}
        <section className="lg:col-span-6">
          <ArcadeCard tone="white">
            <div className="flex items-center justify-between gap-2 mb-5">
              <div>
                <ArcadeBadge tone="lavender">Step {step} of 2</ArcadeBadge>
                <h2 className="mt-2 font-display text-2xl font-extrabold">
                  {step === 1 ? 'Create Your Study Pass' : 'Personalize Your Daily Spark'}
                </h2>
              </div>
              <Sparkles className="h-7 w-7 text-[#FF6B4A] shrink-0" />
            </div>

            {step === 1 ? (
              <form onSubmit={(e) => void handleStep1(e)} className="space-y-4">
                <div>
                  <label className="block font-display text-sm font-bold mb-1.5" htmlFor="onb-email">
                    Email (returning learners sign straight in!)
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

                <p className="text-center text-xs text-[#555]">
                  Existing email? You’ll jump straight to your Home Hub — edit preferences anytime from the Navbar.
                </p>
              </form>
            ) : (
              <form onSubmit={handleOnboard} className="space-y-4">
                {/* Field of Study */}
                <div>
                  <label className="block font-display text-sm font-bold mb-1.5" htmlFor="onb-field">
                    Field of Study or Curiosity
                  </label>
                  <input
                    id="onb-field"
                    type="text"
                    required
                    value={fieldOfStudy}
                    onChange={(e) => setFieldOfStudy(e.target.value)}
                    placeholder="Type anything — e.g. System Design, Astrophysics, Guitar"
                    className="arcade-input w-full px-3.5 py-2.5 text-sm sm:text-base"
                  />
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {FIELD_PRESETS.map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setFieldOfStudy(preset)}
                        className={`rounded-lg border-2 border-[#111] px-2.5 py-1 text-xs font-bold cursor-pointer transition ${
                          fieldOfStudy === preset ? 'bg-[#FFE866]' : 'bg-[#FFFDF5] hover:bg-[#FFE866]/50'
                        }`}
                      >
                        {preset}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Skill Level */}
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

                {/* Primary Goal */}
                <div>
                  <label className="block font-display text-sm font-bold mb-1.5" htmlFor="onb-goal">
                    Main Goal
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {GOAL_PRESETS.map((g) => (
                      <button
                        key={g}
                        type="button"
                        onClick={() => setGoal(g)}
                        className={`rounded-lg border-2 border-[#111] px-2.5 py-1.5 text-xs font-bold cursor-pointer ${
                          goal === g ? 'bg-[#DDD6FE]' : 'bg-white hover:bg-[#DDD6FE]/40'
                        }`}
                      >
                        {g}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Comfort Language */}
                <div>
                  <span className="block font-display text-sm font-bold mb-1.5">
                    Comfort Language (switchable anytime)
                  </span>
                  <LanguagePicker
                    value={preferredLang}
                    onChange={setPreferredLang}
                    fullWidth
                    align="left"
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
                    {submitting ? 'Building Your Spark...' : 'Start Learning Now'}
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
