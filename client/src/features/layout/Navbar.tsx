import { Flame, LogOut, SlidersHorizontal, Sparkles, Zap } from 'lucide-react';
import { useState } from 'react';
import { LanguagePicker } from '../../components/ui/LanguagePicker';
import { getUi } from '../../config/i18n';
import { useApp } from '../../context/AppContext';
import { PreferencesModal } from './PreferencesModal';

interface NavbarProps {
  onGoHome: () => void;
}

/**
 * Responsive fixed Neo-Brutalist top navigation bar.
 * Compact HUD on mobile phones (360px+), expanded badges on tablets and desktops.
 */
export function Navbar({ onGoHome }: NavbarProps) {
  const { user, changeLanguage, logout } = useApp();
  const [prefsOpen, setPrefsOpen] = useState(false);
  const ui = getUi(user?.preferredLang);

  return (
    <>
      <header className="fixed top-0 left-0 right-0 z-40 border-b-[2.5px] border-[#111111] bg-[#FFFDF5]/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-3 py-2.5 sm:px-5 sm:py-3">
          {/* Brand Logo */}
          <button
            onClick={onGoHome}
            className="flex items-center gap-2.5 cursor-pointer text-left shrink-0"
            aria-label="BrainArcade Home"
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-xl border-[2.5px] border-[#111111] bg-[#FFE866] font-display text-lg font-extrabold shadow-[2px_2px_0_#111]">
              B
            </span>
            <div className="leading-none">
              <div className="font-display text-lg sm:text-xl font-extrabold tracking-tight">
                Brain<span className="text-[#FF6B4A]">Arcade</span>
              </div>
              <div className="hidden sm:block font-mono text-[10px] font-bold uppercase tracking-wider text-[#555]">
                Sarvam AI Study Studio
              </div>
            </div>
          </button>

          {/* Right HUD */}
          {user ? (
            <div className="flex items-center gap-1.5 sm:gap-2">
              {/* Custom BrainArcade Comfort Language Picker */}
              <LanguagePicker
                value={user.preferredLang}
                onChange={(lang) => void changeLanguage(lang)}
                compact
                align="right"
              />

              {/* Learning Preferences Button */}
              <button
                type="button"
                onClick={() => setPrefsOpen(true)}
                title="Learning Preferences (Field, Level, Goal)"
                aria-label="Learning Preferences"
                className="flex h-10 items-center gap-1.5 rounded-xl border-2 border-[#111111] bg-white px-2.5 font-mono text-xs font-bold cursor-pointer shadow-[2px_2px_0_#111] hover:bg-[#FFE866]"
              >
                <SlidersHorizontal className="h-4 w-4 shrink-0" />
                <span className="hidden md:inline">{ui.prefs}</span>
              </button>

              {/* Streak Chip */}
              <div
                title="Daily Learning Streak"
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

              {/* Sign Out */}
              <button
                type="button"
                onClick={logout}
                title="Switch Profile / Sign Out"
                aria-label="Switch Profile"
                className="flex h-10 w-10 items-center justify-center rounded-xl border-2 border-[#111111] bg-white cursor-pointer shadow-[2px_2px_0_#111] hover:bg-[#FFE866]"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <span className="inline-flex items-center gap-1.5 rounded-full border-2 border-[#111111] bg-[#FFE866] px-3 py-1 font-mono text-[11px] font-bold uppercase shadow-[2px_2px_0_#111]">
              <Sparkles className="h-3.5 w-3.5" />
              5 Sarvam AI Models
            </span>
          )}
        </div>
      </header>

      <PreferencesModal open={prefsOpen} onClose={() => setPrefsOpen(false)} />
    </>
  );
}
