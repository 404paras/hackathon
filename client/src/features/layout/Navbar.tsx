import {
  AlertTriangle,
  ArrowLeft,
  Check,
  ChevronDown,
  Flame,
  KeyRound,
  Languages,
  LogOut,
  Settings,
  Sparkles,
  X,
  Zap,
} from 'lucide-react';
import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { BrandIcon } from '../../components/ui/BrandIcon';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { LANGUAGES } from '../../config/constants';
import { getUi } from '../../config/i18n';
import { useApp, type SettingsTab } from '../../context/AppContext';
import type { SupportedLang } from '../../types';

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
  const {
    user,
    logout,
    changeLanguage,
    aiUnavailableMessage,
    dismissAiUnavailable,
  } = useApp();
  const [profileOpen, setProfileOpen] = useState(false);
  // Mount the (lazy) modal only after first open so its chunk isn't fetched up front.
  const [profileMounted, setProfileMounted] = useState(false);
  const [signOutOpen, setSignOutOpen] = useState(false);
  const [langOpen, setLangOpen] = useState(false);
  const langMenuRef = useRef<HTMLDivElement>(null);
  const ui = getUi(user?.preferredLang);

  const activeLangMeta =
    LANGUAGES.find((l) => l.code === user?.preferredLang) ?? LANGUAGES[0];

  useEffect(() => {
    if (!langOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      if (langMenuRef.current && !langMenuRef.current.contains(e.target as Node)) {
        setLangOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLangOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [langOpen]);

  const handleQuickLangSelect = (code: SupportedLang) => {
    setLangOpen(false);
    if (!user || code === user.preferredLang) return;
    void changeLanguage(code);
  };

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
                title={ui.navBack}
                aria-label={ui.navBack}
                className="flex h-10 items-center gap-1 rounded-xl border-2 border-[#111111] bg-[#FFE866] px-2.5 font-mono text-xs font-extrabold cursor-pointer shadow-[2px_2px_0_#111] hover:bg-[#FF6B4A] transition shrink-0"
              >
                <ArrowLeft className="h-4 w-4" />
                <span className="hidden sm:inline">{ui.navBack}</span>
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

              {/* 1-Click Comfort Language Switcher (all 12 languages) */}
              <div ref={langMenuRef} className="relative">
                <button
                  type="button"
                  onClick={() => setLangOpen((prev) => !prev)}
                  aria-haspopup="listbox"
                  aria-expanded={langOpen}
                  aria-label={`${ui.navLanguage}: ${activeLangMeta.label}`}
                  title={`${ui.navLanguage}: ${activeLangMeta.label}`}
                  className={`flex h-10 items-center gap-1 rounded-xl border-2 border-[#111111] px-2 sm:px-2.5 font-mono text-xs font-extrabold cursor-pointer shadow-[2px_2px_0_#111] transition ${
                    langOpen ? 'bg-[#FFE866]' : 'bg-white hover:bg-[#FFE866]'
                  }`}
                >
                  <Languages className="h-4 w-4 shrink-0" />
                  <span className="max-w-[4.75rem] truncate">{activeLangMeta.shortLabel}</span>
                  <ChevronDown
                    className={`hidden sm:block h-3.5 w-3.5 transition-transform ${
                      langOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>

                {langOpen && (
                  <div
                    role="listbox"
                    aria-label={ui.navLanguage}
                    className="absolute right-0 mt-2 w-60 max-w-[calc(100vw-1.5rem)] rounded-2xl border-[2.5px] border-[#111111] bg-[#FFFDF5] p-1.5 shadow-[5px_5px_0_#111] z-50"
                  >
                    <div className="px-2.5 py-1.5 font-mono text-[10px] font-extrabold uppercase tracking-wider text-[#555] border-b border-dashed border-[#111]/20 mb-1">
                      12 Comfort Languages · Sarvam
                    </div>
                    <div className="max-h-72 overflow-y-auto space-y-0.5 pr-0.5">
                      {LANGUAGES.map((lang) => {
                        const selected = lang.code === user.preferredLang;
                        return (
                          <button
                            key={lang.code}
                            type="button"
                            role="option"
                            aria-selected={selected}
                            onClick={() => handleQuickLangSelect(lang.code)}
                            className={`flex min-h-[40px] w-full items-center justify-between gap-2 rounded-xl border-2 px-2.5 py-1.5 text-left text-xs font-bold cursor-pointer transition ${
                              selected
                                ? 'border-[#111] bg-[#FFE866] shadow-[2px_2px_0_#111]'
                                : 'border-transparent hover:border-[#111] hover:bg-white'
                            }`}
                          >
                            <span className="truncate text-[#111]">{lang.label}</span>
                            <span className="flex items-center gap-1 shrink-0 font-mono text-[10px] uppercase text-[#444]">
                              {lang.shortLabel}
                              {selected && <Check className="h-3.5 w-3.5 text-[#111]" />}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              {/* Settings Page Button (/settings) */}
              <button
                type="button"
                onClick={() => onOpenSettings('track')}
                title="Settings (Learning Profile, Language, Quiz & Sarvam AI Key)"
                aria-label={ui.navSettings}
                className={`flex h-10 items-center gap-1.5 rounded-xl border-2 border-[#111111] px-2.5 font-mono text-xs font-bold cursor-pointer shadow-[2px_2px_0_#111] transition ${
                  isSettingsActive ? 'bg-[#FFE866]' : 'bg-white hover:bg-[#FFE866]'
                }`}
              >
                <Settings className="h-4 w-4 shrink-0" />
                <span className="hidden lg:inline">{ui.navSettings}</span>
              </button>

              {/* Sign Out */}
              <button
                type="button"
                onClick={() => setSignOutOpen(true)}
                title={ui.signOutConfirm}
                aria-label={ui.signOutConfirm}
                className="flex h-10 w-10 items-center justify-center rounded-xl border-2 border-[#111111] bg-white cursor-pointer shadow-[2px_2px_0_#111] hover:bg-[#FFE1D9] transition"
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

      {user && (
        <ConfirmDialog
          open={signOutOpen}
          title={ui.signOutTitle}
          subtitle="BRAINARCADE SESSION"
          description={ui.signOutDesc(user.name)}
          note={user.isDemo ? ui.signOutDemoNote : ui.signOutSavedNote}
          confirmLabel={ui.signOutConfirm}
          cancelLabel={ui.staySignedIn}
          tone="coral"
          icon="logout"
          onCancel={() => setSignOutOpen(false)}
          onConfirm={() => {
            setSignOutOpen(false);
            logout();
          }}
        />
      )}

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
