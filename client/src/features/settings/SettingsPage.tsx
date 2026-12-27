import {
  CheckCircle2,
  Compass,
  KeyRound,
  Loader2,
  Save,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { ArcadeBadge } from '../../components/ui/ArcadeBadge';
import { ArcadeButton } from '../../components/ui/ArcadeButton';
import { ArcadeCard } from '../../components/ui/ArcadeCard';
import { LanguagePicker } from '../../components/ui/LanguagePicker';
import { MultiTagSelector } from '../../components/ui/MultiTagSelector';
import {
  FIELD_PRESETS,
  GOAL_PRESETS,
  MCQ_COUNT_OPTIONS,
  SKILL_LEVELS,
  getMinMcqToPass,
  type McqCountOption,
} from '../../config/constants';
import { useApp, type SettingsTab } from '../../context/AppContext';
import { authApi } from '../../services/api/authApi';
import type { SkillLevel, SupportedLang } from '../../types';

interface SettingsPageProps {
  initialTab?: SettingsTab;
  onSelectTab: (tab: SettingsTab) => void;
  onSavedTrack?: () => void;
}

function normalizeList(items: string[]): string {
  return items
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean)
    .join('|');
}

/**
 * Dedicated `/settings` page with generous breathing room and logical sectioning:
 * 1) Learning Profile (Fields, Level, Goals — regenerates tailored Learning Paths on save)
 * 2) Language & Quiz (Comfort Language + Default Mastery Quiz length)
 * 3) API & Connections (Live-verified Bring-Your-Own Sarvam API Key — AES-256-GCM + SHA-256)
 */
export function SettingsPage({
  initialTab = 'track',
  onSelectTab,
  onSavedTrack,
}: SettingsPageProps) {
  const {
    user,
    byokStatus,
    defaultMcqCount,
    setDefaultMcqCount,
    setByokStatus,
    dismissAiUnavailable,
    setSessionUser,
    refreshDashboard,
    showToast,
  } = useApp();

  const [activeTab, setActiveTab] = useState<SettingsTab>(initialTab);
  const [fields, setFields] = useState<string[]>([FIELD_PRESETS[0]]);
  const [level, setLevel] = useState<SkillLevel>('intermediate');
  const [goals, setGoals] = useState<string[]>([GOAL_PRESETS[0]]);
  const [preferredLang, setPreferredLang] = useState<SupportedLang>('en-IN');
  const [quizCount, setQuizCount] = useState<McqCountOption>(defaultMcqCount);
  const [savingTrack, setSavingTrack] = useState(false);
  const [savingExp, setSavingExp] = useState(false);

  const [apiKeyInput, setApiKeyInput] = useState('');
  const [verifyingKey, setVerifyingKey] = useState(false);
  const [removingKey, setRemovingKey] = useState(false);
  const [keyError, setKeyError] = useState<string | null>(null);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    if (user) {
      setFields(
        user.fieldsOfStudy && user.fieldsOfStudy.length > 0
          ? user.fieldsOfStudy
          : [user.fieldOfStudy || FIELD_PRESETS[0]]
      );
      setLevel(user.level);
      setGoals(
        user.goals && user.goals.length > 0 ? user.goals : [user.goal || GOAL_PRESETS[0]]
      );
      setPreferredLang(user.preferredLang);
      setQuizCount(defaultMcqCount);
    }
    // Reset only on account switch, not when a save elsewhere replaces the user object.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id, defaultMcqCount]);

  const trackChanged = useMemo(() => {
    if (!user) return false;
    const origFields =
      user.fieldsOfStudy && user.fieldsOfStudy.length > 0
        ? user.fieldsOfStudy
        : [user.fieldOfStudy];
    const origGoals = user.goals && user.goals.length > 0 ? user.goals : [user.goal];
    return (
      normalizeList(fields) !== normalizeList(origFields) ||
      normalizeList(goals) !== normalizeList(origGoals) ||
      level !== user.level
    );
  }, [user, fields, goals, level]);

  if (!user) return null;

  const switchTab = (tab: SettingsTab) => {
    setActiveTab(tab);
    onSelectTab(tab);
  };

  const handleSaveLearningProfile = async () => {
    try {
      setSavingTrack(true);
      const cleanFields = fields.length > 0 ? fields : [FIELD_PRESETS[0]];
      const cleanGoals = goals.length > 0 ? goals : [GOAL_PRESETS[0]];

      const { user: updated } = await authApi.updateProfile(user.id, {
        fieldsOfStudy: cleanFields,
        fieldOfStudy: cleanFields.join(', '),
        level,
        goals: cleanGoals,
        goal: cleanGoals.join(' · '),
      });
      setSessionUser(updated);
      await refreshDashboard(updated.id);
      showToast(
        trackChanged
          ? 'Profile updated & 3 fresh Learning Paths generated! (XP & Seals safe)'
          : 'Learning profile saved!',
        'success'
      );
      if (trackChanged && onSavedTrack) {
        onSavedTrack();
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not update learning profile', 'error');
    } finally {
      setSavingTrack(false);
    }
  };

  const handleSaveExperience = async () => {
    try {
      setSavingExp(true);
      setDefaultMcqCount(quizCount);
      const { user: updated } = await authApi.updateProfile(user.id, { preferredLang });
      setSessionUser(updated);
      await refreshDashboard(updated.id);
      showToast('Language & Quiz settings saved!', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not save settings', 'error');
    } finally {
      setSavingExp(false);
    }
  };

  const handleVerifyAndSaveKey = async () => {
    const trimmed = apiKeyInput.trim();
    if (trimmed.length < 12) {
      setKeyError('Please paste a valid Sarvam API key (starts with sk_).');
      return;
    }
    try {
      setVerifyingKey(true);
      setKeyError(null);
      const status = await authApi.saveSarvamKey(trimmed);
      setByokStatus(status);
      setApiKeyInput('');
      dismissAiUnavailable();
      showToast('Live test passed! Your Sarvam API key is encrypted & active.', 'success');
    } catch (err) {
      setKeyError(
        err instanceof Error
          ? err.message
          : 'Live test failed. Please check that your Sarvam API key is active.'
      );
    } finally {
      setVerifyingKey(false);
    }
  };

  const handleRemoveKey = async () => {
    try {
      setRemovingKey(true);
      setKeyError(null);
      const status = await authApi.removeSarvamKey();
      setByokStatus(status);
      showToast('Custom Sarvam API key removed. Switched back to server AI.', 'info');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not remove custom key', 'error');
    } finally {
      setRemovingKey(false);
    }
  };

  const navItems: Array<{
    id: SettingsTab;
    label: string;
    desc: string;
    icon: typeof Compass;
    tone: string;
  }> = [
    {
      id: 'track',
      label: 'Learning Profile',
      desc: 'Fields, skill level & goals',
      icon: Compass,
      tone: 'bg-[#FFE866]',
    },
    {
      id: 'experience',
      label: 'Language & Quiz',
      desc: 'Comfort language & MCQ count',
      icon: SlidersHorizontal,
      tone: 'bg-[#A7F3D0]',
    },
    {
      id: 'aiKey',
      label: 'API & Connections',
      desc: 'Bring your own Sarvam AI key',
      icon: KeyRound,
      tone: 'bg-[#DDD6FE]',
    },
  ];

  return (
    <main className="mx-auto max-w-5xl px-3 py-5 sm:px-5 sm:py-8 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="font-mono text-xs font-bold uppercase tracking-wider text-[#555]">
            {user.name} · {user.email}
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold mt-0.5">Settings</h1>
        </div>
        {byokStatus.configured && (
          <ArcadeBadge tone="mint">
            <KeyRound className="h-3.5 w-3.5" />
            Custom AI Key Active ({byokStatus.hint})
          </ArcadeBadge>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <aside className="lg:col-span-4 grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-1 gap-2.5">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => switchTab(item.id)}
                className={`flex items-start gap-3 rounded-2xl border-2 border-[#111] p-3.5 text-left cursor-pointer transition ${
                  active
                    ? `${item.tone} shadow-[3px_3px_0_#111]`
                    : 'bg-white hover:bg-[#FFFDF5] shadow-[2px_2px_0_#111]'
                }`}
              >
                <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border-2 border-[#111] bg-white">
                  <Icon className="h-4 w-4" />
                </span>
                <div className="min-w-0">
                  <div className="font-display text-sm sm:text-base font-extrabold leading-tight">
                    {item.label}
                  </div>
                  <div className="text-xs text-[#444] mt-0.5 leading-snug">{item.desc}</div>
                </div>
              </button>
            );
          })}
        </aside>

        <section className="lg:col-span-8">
          {activeTab === 'track' && (
            <ArcadeCard tone="white" className="space-y-6">
              <div>
                <h2 className="font-display text-xl sm:text-2xl font-extrabold">
                  Learning Profile
                </h2>
                <p className="text-sm text-[#555] mt-1">
                  Updating your Fields, Skill Level, or Goals immediately generates fresh Learning
                  Paths and Today&apos;s Daily Spark.{' '}
                  <strong>Your earned XP, Streak &amp; Mastery Seals stay 100% safe.</strong>
                </p>
              </div>

              <MultiTagSelector
                label="Fields of Study or Curiosity"
                selected={fields}
                presets={FIELD_PRESETS}
                maxSelected={3}
                placeholder="Type any topic (e.g., Math, Rust, Quantum Physics)..."
                accentTone="yellow"
                onChange={setFields}
              />

              <div className="space-y-2.5">
                <div>
                  <span className="block font-display text-sm font-extrabold">Skill Level</span>
                  <p className="text-xs text-[#555]">
                    Adjusts depth of visual analogies, diagrams, and scenario quizzes.
                  </p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {SKILL_LEVELS.map((item) => (
                    <button
                      key={item.value}
                      type="button"
                      onClick={() => setLevel(item.value)}
                      className={`rounded-xl border-2 border-[#111] p-3 text-left cursor-pointer transition ${
                        level === item.value
                          ? 'bg-[#A7F3D0] shadow-[3px_3px_0_#111]'
                          : 'bg-[#FFFDF5] hover:bg-white'
                      }`}
                    >
                      <div className="font-display text-sm font-extrabold">{item.label}</div>
                      <div className="text-xs text-[#444] mt-0.5 leading-snug">{item.desc}</div>
                    </button>
                  ))}
                </div>
              </div>

              <MultiTagSelector
                label="Learning Goals"
                selected={goals}
                presets={GOAL_PRESETS}
                maxSelected={2}
                placeholder="Add custom goal (e.g., Ace GATE exam)..."
                accentTone="lavender"
                onChange={setGoals}
              />

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-t-2 border-dashed border-[#111]/20 pt-4">
                <span className="font-mono text-xs font-bold text-[#444]">
                  {trackChanged
                    ? '✨ Saving will generate 3 new Learning Paths for these preferences.'
                    : 'No track changes yet.'}
                </span>

                <ArcadeButton
                  type="button"
                  variant="coral"
                  disabled={savingTrack}
                  onClick={() => void handleSaveLearningProfile()}
                  className="shrink-0 py-3 px-5"
                >
                  {savingTrack ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Generating New Paths...
                    </>
                  ) : trackChanged ? (
                    <>
                      <Sparkles className="h-4 w-4" />
                      Save &amp; Generate New Paths
                    </>
                  ) : (
                    <>
                      <Save className="h-4 w-4" />
                      Save Profile
                    </>
                  )}
                </ArcadeButton>
              </div>
            </ArcadeCard>
          )}

          {activeTab === 'experience' && (
            <ArcadeCard tone="white" className="space-y-6">
              <div>
                <h2 className="font-display text-xl sm:text-2xl font-extrabold">
                  Language &amp; Quiz Experience
                </h2>
                <p className="text-sm text-[#555] mt-1">
                  Customize how BrainArcade speaks and quizzes you. Changes here never reset your
                  Learning Paths.
                </p>
              </div>

              <div className="space-y-2.5">
                <span className="block font-display text-sm font-extrabold">Comfort Language</span>
                <p className="text-xs text-[#555]">
                  Translates briefs, deep dives, quizzes, and Bulbul voice narration automatically.
                </p>
                <LanguagePicker
                  value={preferredLang}
                  onChange={setPreferredLang}
                  fullWidth
                  align="left"
                  direction="down"
                />
              </div>

              <div className="space-y-3">
                <div>
                  <span className="block font-display text-sm font-extrabold">
                    Default Mastery Quiz Length
                  </span>
                  <p className="text-xs text-[#555]">
                    Choose how many scenario MCQs to generate by default (you can also switch
                    dynamically inside any quiz).
                  </p>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {MCQ_COUNT_OPTIONS.map((count) => {
                    const selected = quizCount === count;
                    const passNeeded = getMinMcqToPass(count);
                    return (
                      <button
                        key={count}
                        type="button"
                        onClick={() => setQuizCount(count)}
                        className={`rounded-xl border-2 border-[#111] p-3.5 text-center cursor-pointer transition ${
                          selected
                            ? 'bg-[#FFE866] shadow-[3px_3px_0_#111]'
                            : 'bg-[#FFFDF5] hover:bg-white'
                        }`}
                      >
                        <div className="font-display text-lg font-extrabold">{count} MCQs</div>
                        <div className="font-mono text-[11px] font-bold text-[#444] mt-0.5">
                          Pass: {passNeeded}/{count}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex justify-end border-t-2 border-dashed border-[#111]/20 pt-4">
                <ArcadeButton
                  type="button"
                  variant="coral"
                  disabled={savingExp}
                  onClick={() => void handleSaveExperience()}
                  className="py-3 px-5"
                >
                  <Save className="h-4 w-4" />
                  {savingExp ? 'Saving...' : 'Save Experience Settings'}
                </ArcadeButton>
              </div>
            </ArcadeCard>
          )}

          {activeTab === 'aiKey' && (
            <ArcadeCard tone="white" className="space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h2 className="font-display text-xl sm:text-2xl font-extrabold">
                    API &amp; Connections
                  </h2>
                  <p className="text-sm text-[#555] mt-1">
                    If the shared server AI is ever down or rate-limited, plug in your own Sarvam AI
                    key to keep generating briefs, audio, and quizzes without interruption.
                  </p>
                </div>
                <ArcadeBadge tone={byokStatus.configured ? 'mint' : 'white'}>
                  {byokStatus.configured ? 'Custom Key Active' : 'Using Server AI'}
                </ArcadeBadge>
              </div>

              {byokStatus.configured && (
                <div className="rounded-2xl border-2 border-[#047857] bg-[#A7F3D0]/45 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-1.5 font-display text-sm font-extrabold text-[#047857]">
                      <CheckCircle2 className="h-4 w-4" />
                      Verified Key Connected ({byokStatus.hint})
                    </div>
                    {byokStatus.keyHashPrefix && (
                      <div className="font-mono text-[11px] font-bold text-[#333]">
                        SHA-256 fingerprint: {byokStatus.keyHashPrefix}…
                      </div>
                    )}
                  </div>
                  <ArcadeButton
                    type="button"
                    variant="white"
                    disabled={removingKey}
                    onClick={() => void handleRemoveKey()}
                    className="!py-2 !px-3.5 text-xs shrink-0"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    {removingKey ? 'Removing...' : 'Remove Key'}
                  </ArcadeButton>
                </div>
              )}

              <div className="space-y-2.5">
                <label className="block font-display text-xs font-extrabold uppercase tracking-wide">
                  {byokStatus.configured ? 'Replace Custom Sarvam API Key' : 'Add Sarvam API Key'}
                </label>
                <div className="flex flex-col sm:flex-row gap-2.5">
                  <input
                    type="password"
                    autoComplete="off"
                    value={apiKeyInput}
                    onChange={(e) => {
                      setApiKeyInput(e.target.value);
                      setKeyError(null);
                    }}
                    placeholder="sk_••••••••••••••••••••••••"
                    className="arcade-input flex-1 px-3.5 py-2.5 font-mono text-sm"
                  />
                  <ArcadeButton
                    type="button"
                    variant="ink"
                    disabled={verifyingKey || !apiKeyInput.trim()}
                    onClick={() => void handleVerifyAndSaveKey()}
                    className="shrink-0"
                  >
                    {verifyingKey ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Testing Key...
                      </>
                    ) : (
                      <>
                        <KeyRound className="h-4 w-4" />
                        Verify &amp; Add Key
                      </>
                    )}
                  </ArcadeButton>
                </div>

                {keyError && (
                  <p className="rounded-xl border-2 border-[#B91C1C] bg-[#FFE1D9] px-3.5 py-2.5 text-xs font-bold text-[#991B1B]">
                    {keyError}
                  </p>
                )}
              </div>

              <div className="rounded-2xl border-2 border-dashed border-[#111]/30 bg-[#FFFDF5] p-4 flex items-start gap-3 text-xs text-[#333]">
                <ShieldCheck className="h-5 w-5 shrink-0 text-[#047857] mt-0.5" />
                <div className="leading-relaxed">
                  <strong>Live-tested &amp; protected:</strong> Clicking <em>Verify &amp; Add Key</em>{' '}
                  sends a live test request to Sarvam AI first — invalid keys are rejected and never
                  saved. Valid keys are encrypted with <strong>AES-256-GCM</strong> inside an{' '}
                  <strong>HttpOnly</strong> cookie bound to your session alongside a{' '}
                  <strong>SHA-256</strong> fingerprint — never stored in plaintext or exposed to
                  browser JavaScript.
                </div>
              </div>
            </ArcadeCard>
          )}
        </section>
      </div>
    </main>
  );
}
