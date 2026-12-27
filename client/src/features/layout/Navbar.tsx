import {
  AlertTriangle,
  ArrowLeft,
  Flame,
  KeyRound,
  LogOut,
  Settings,
  Sparkles,
  X,
  Zap,
} from 'lucide-react';
import { lazy, Suspense, useState } from 'react';
import { BrandIcon } from '../../components/ui/BrandIcon';
import { getUi } from '../../config/i18n';
import { useApp, type SettingsTab } from '../../context/AppContext';

const ProfileModal = lazy(() => import('./ProfileModal').then((m) => ({ default: m.ProfileModal })));

interface NavbarProps {
  canGoBack: boolean;
  isSettingsActive: boolean;
  onGoBack: () => void;
  onGoHome: () => void;
  onOpenSettings: (tab?: SettingsTab) => void;
}

/**
 * Responsive sticky Neo-Brutalist top navigation bar with contextual Back button,
 * dedicated Settings link (`/settings`), Profile modal, and an automatic AI-Down BYOK banner.
 */
export function Navbar({
  canGoBack,
  isSettingsActive,
  onGoBack,
  onGoHome,
  onOpenSettings,
}: NavbarProps) {
  const { user, logout, aiUnavailableMessage, dismissAiUnavailable } = useApp();
  const [profileOpen, setProfileOpen] = useState(false);
  // Mount the (lazy) modal only after first open so its chunk isn't fetched up front.
  const [profileMounted, setProfileMounted] = useState(false);
  const ui = getUi(user?.preferredLang);

  const initials =
    user?.name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((s) => s[0]?.toUpperCase() || '')
      .join('') || 'B';

  return (
    <>
      <header className="sticky top-0 z-40 border-b-[2.5px] border-[#111111] bg-[#FFFDF5]/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-3 py-2.5 sm:px-5 sm:py-3">
          {/* Left: Contextual Back Button + Brand Logo */}
          <div className="flex items-center gap-2 min-w-0">
            {user && canGoBack && (
              <button
                type="button"
                onClick={onGoBack}
                title="Go Back"
                aria-label="Go Back"
                className="flex h-10 items-center gap-1 rounded-xl border-2 border-[#111111] bg-[#FFE866] px-2.5 font-mono text-xs font-extrabold cursor-pointer shadow-[2px_2px_0_#111] hover:bg-[#FF6B4A] transition shrink-0"
              >
                <ArrowLeft className="h-4 w-4" />
                <span className="hidden sm:inline">Back</span>
              </button>
            )}

            <button
              onClick={onGoHome}
              className="flex items-center gap-2.5 cursor-pointer text-left shrink-0"
              aria-label="BrainArcade Home"
            >
              <BrandIcon size="md" />
              <div className={`leading-none ${user ? 'hidden sm:block' : ''}`}>
                <div className="font-display text-lg sm:text-xl font-extrabold tracking-tight">
                  Brain<span className="text-[#FF6B4A]">Arcade</span>
                </div>
                <div className="hidden sm:block font-mono text-[10px] font-bold uppercase tracking-wider text-[#555]">
                  Study Studio
                </div>
              </div>
            </button>
          </div>

          {/* Right HUD */}
          {user ? (
            <div className="flex items-center gap-1.5 sm:gap-2">
              {/* Streak Chip */}
              <div
                title="Daily Learning Streak (Complete Today's Daily Spark)"
                className="flex h-10 items-center gap-1 rounded-xl border-2 border-[#111111] bg-[#FFE1D9] px-2 sm:px-2.5 font-mono text-xs font-bold shadow-[2px_2px_0_#111]"
              >
                <Flame className="h-4 w-4 text-[#FF6B4A] fill-[#FF6B4A]" />
                <span>{user.streakCount}</span>
                <span className="hidden lg:inline">{ui.days}</span>
              </div>

              {/* XP Chip */}
              <div
                title="Total Experience Points"
                className="hidden sm:flex h-10 items-center gap-1 rounded-xl border-2 border-[#111111] bg-[#A7F3D0] px-2.5 font-mono text-xs font-bold shadow-[2px_2px_0_#111]"
              >
                <Zap className="h-3.5 w-3.5 text-[#111] fill-[#FFE866]" />
                <span>{user.totalXp}</span>
                <span className="hidden md:inline">XP</span>
              </div>

              {/* Profile & Shareable Card Button */}
              <button
                type="button"
                onClick={() => {
                  setProfileMounted(true);
                  setProfileOpen(true);
                }}
                title="View Profile, Stamps & Download Shareable Card"
                aria-label="Learner Profile"
                className="flex h-10 items-center gap-2 rounded-xl border-2 border-[#111111] bg-[#DDD6FE] px-2 sm:px-2.5 font-mono text-xs font-extrabold cursor-pointer shadow-[2px_2px_0_#111] hover:bg-[#FFE866] transition"
              >
                <span className="flex h-6 w-6 items-center justify-center rounded-lg border border-[#111] bg-[#FF6B4A] font-display text-[11px] font-extrabold text-[#111]">
                  {initials}
                </span>
                <span className="hidden md:inline">{ui.profile}</span>
              </button>

              {/* Settings Page Button (/settings) */}
              <button
                type="button"
                onClick={() => onOpenSettings('track')}
                title="Settings (Learning Profile, Language, Quiz & Sarvam AI Key)"
                aria-label="Settings"
                className={`flex h-10 items-center gap-1.5 rounded-xl border-2 border-[#111111] px-2.5 font-mono text-xs font-bold cursor-pointer shadow-[2px_2px_0_#111] transition ${
                  isSettingsActive ? 'bg-[#FFE866]' : 'bg-white hover:bg-[#FFE866]'
                }`}
              >
                <Settings className="h-4 w-4 shrink-0" />
                <span className="hidden md:inline">Settings</span>
              </button>

              {/* Sign Out */}
              <button
                type="button"
                onClick={() => window.confirm('Sign out of BrainArcade?') && logout()}
                title="Sign out"
                aria-label="Sign out"
                className="flex h-10 w-10 items-center justify-center rounded-xl border-2 border-[#111111] bg-white cursor-pointer shadow-[2px_2px_0_#111] hover:bg-[#FFE866]"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <span className="inline-flex items-center gap-1.5 rounded-full border-2 border-[#111111] bg-[#FFE866] px-3 py-1 font-mono text-[11px] font-bold uppercase shadow-[2px_2px_0_#111]">
              <Sparkles className="h-3.5 w-3.5" />
              Study made simple
            </span>
          )}
        </div>

        {/* Automatic AI-Down Fallback Banner -> Opens `/settings?tab=aiKey` */}
        {user && aiUnavailableMessage && (
          <div className="border-t-2 border-[#111] bg-[#FFE1D9] px-3 py-2 sm:px-5">
            <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2 font-bold text-[#111]">
                <AlertTriangle className="h-4 w-4 shrink-0 text-[#B91C1C]" />
                <span>{aiUnavailableMessage}</span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onOpenSettings('aiKey')}
                  className="inline-flex items-center gap-1.5 rounded-lg border-2 border-[#111] bg-[#FFE866] px-2.5 py-1 font-mono text-[11px] font-extrabold cursor-pointer shadow-[2px_2px_0_#111] hover:bg-white"
                >
                  <KeyRound className="h-3.5 w-3.5" />
                  Add Your Sarvam API Key
                </button>
                <button
                  type="button"
                  onClick={dismissAiUnavailable}
                  aria-label="Dismiss AI alert"
                  className="rounded-lg border border-[#111] bg-white p-1 cursor-pointer hover:bg-[#FFE866]"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>
        )}
      </header>

      {profileMounted && (
        <Suspense fallback={null}>
          <ProfileModal
            open={profileOpen}
            onClose={() => setProfileOpen(false)}
            onOpenPreferences={() => onOpenSettings('track')}
          />
        </Suspense>
      )}
    </>
  );
}
