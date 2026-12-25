import { Flame, Globe, LogOut, Sparkles, Zap } from 'lucide-react';
import { LANGUAGES } from '../../config/constants';
import { useApp } from '../../context/AppContext';
import type { SupportedLang } from '../../types';

interface NavbarProps {
  onGoHome: () => void;
}

/**
 * Responsive sticky Neo-Brutalist top navigation bar.
 * Compact HUD on mobile phones (360px+), expanded badges on tablets and desktops.
 */
export function Navbar({ onGoHome }: NavbarProps) {
  const { user, changeLanguage, logout } = useApp();

  return (
    <header className="sticky top-0 z-40 border-b-[2.5px] border-[#111111] bg-[#FFFDF5]/95 backdrop-blur-sm">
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
          <div className="flex items-center gap-1.5 sm:gap-2.5">
            {/* Comfort Language Selector */}
            <div className="relative flex items-center">
              <Globe className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-[#111]" />
              <select
                aria-label="Comfort Language"
                value={user.preferredLang}
                onChange={(e) => changeLanguage(e.target.value as SupportedLang)}
                className="h-10 cursor-pointer appearance-none rounded-xl border-2 border-[#111111] bg-[#DDD6FE] pl-7 pr-6 font-mono text-xs font-bold shadow-[2px_2px_0_#111] focus:outline-none"
              >
                {LANGUAGES.map((lang) => (
                  <option key={lang.code} value={lang.code}>
                    {lang.shortLabel}
                  </option>
                ))}
              </select>
            </div>

            {/* Streak Chip */}
            <div
              title="Daily Learning Streak"
              className="flex h-10 items-center gap-1 rounded-xl border-2 border-[#111111] bg-[#FFE1D9] px-2.5 font-mono text-xs font-bold shadow-[2px_2px_0_#111]"
            >
              <Flame className="h-4 w-4 text-[#FF6B4A] fill-[#FF6B4A]" />
              <span>{user.streakCount}</span>
              <span className="hidden md:inline">days</span>
            </div>

            {/* XP Chip */}
            <div
              title="Total Experience Points"
              className="flex h-10 items-center gap-1 rounded-xl border-2 border-[#111111] bg-[#A7F3D0] px-2.5 font-mono text-xs font-bold shadow-[2px_2px_0_#111]"
            >
              <Zap className="h-3.5 w-3.5 text-[#111] fill-[#FFE866]" />
              <span>{user.totalXp}</span>
              <span className="hidden sm:inline">XP</span>
            </div>

            {/* Demo Badge (tablet+) */}
            {user.isDemo && (
              <span className="hidden lg:inline-flex h-10 items-center gap-1 rounded-xl border-2 border-[#111111] bg-[#FFE866] px-2.5 font-mono text-[11px] font-bold uppercase shadow-[2px_2px_0_#111]">
                <Sparkles className="h-3.5 w-3.5" />
                Demo
              </span>
            )}

            {/* Sign Out */}
            <button
              onClick={logout}
              title="Switch Profile / Exit"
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
  );
}
