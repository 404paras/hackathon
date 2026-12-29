import { ChevronDown, Headphones, Loader2, Pause, Play, RotateCcw } from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { LANGUAGES } from '../../config/constants';
import { getUi } from '../../config/i18n';
import {
  AUDIO_PLAYBACK_RATES,
  useAudioSpark,
  type AudioPlaybackRate,
} from '../../hooks/useAudioSpark';
import type { SupportedLang } from '../../types';

interface AudioSparkPlayerProps {
  script: string;
  languageCode: SupportedLang;
  translating?: boolean;
  /** Optional custom heading (e.g., "Listen to Step 02") */
  title?: string;
  /** Compact visual mode for inline cards like Deep Dive steps */
  compact?: boolean;
  /** Optional callback fired when audio finishes playing naturally */
  onEnded?: () => void;
  /** Optional key that triggers auto-play when changed (e.g., Auto-Next Step) */
  autoPlayKey?: string | null;
  /** Optional extra control rendered in the header row */
  headerExtra?: ReactNode;
  /** Pre-synthesize & buffer audio automatically once script is ready (never while translating) */
  preload?: boolean;
}

const WAVE_BARS = [10, 18, 12, 22, 14, 24, 10, 20, 15, 22, 12, 18, 14, 20];

function formatTime(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${s < 10 ? '0' : ''}${s}`;
}

/**
 * Interactive Sarvam Bulbul v4 Flash Audio player with animated waveform and
 * Neo-Brutalist 1x / 1.25x / 1.5x / 1.75x / 2x playback speed selector.
 * Blocks playback while translation is in flight so Bulbul NEVER reads a stale script.
 */
export function AudioSparkPlayer({
  script,
  languageCode,
  translating = false,
  title,
  compact = false,
  onEnded,
  autoPlayKey,
  headerExtra,
  preload = false,
}: AudioSparkPlayerProps) {
  const { loading, playing, rate, currentTime, duration, error, togglePlay, seekTo, setPlaybackRate } =
    useAudioSpark(script, languageCode, {
      onEnded,
      autoPlayKey,
      preload: preload && !translating,
    });

  const [speedOpen, setSpeedOpen] = useState(false);
  const speedMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!speedOpen) return;
    const onOutside = (e: MouseEvent) => {
      if (speedMenuRef.current && !speedMenuRef.current.contains(e.target as Node)) {
        setSpeedOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, [speedOpen]);

  const ui = getUi(languageCode);
  const langLabel = LANGUAGES.find((l) => l.code === languageCode)?.shortLabel ?? 'EN';
  const progressPct = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;
  const busy = loading || translating;

  const handleSelectRate = (next: AudioPlaybackRate) => {
    setPlaybackRate(next);
    setSpeedOpen(false);
  };

  return (
    <div
      className={`rounded-2xl border-[2.5px] border-[#111] bg-[#DDD6FE] shadow-[4px_4px_0_#111] ${
        compact ? 'p-3' : 'p-4'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
        <div className="flex items-center gap-2 font-display text-sm sm:text-base font-extrabold">
          <Headphones className="h-4 w-4 text-[#6D28D9] shrink-0" />
          <span>{translating ? ui.preparingAudio : title || ui.listenAudioSpark}</span>
        </div>

        <div className="flex items-center gap-1.5">
          {headerExtra}
          <span className="rounded-full border-2 border-[#111] bg-white px-2.5 py-0.5 font-mono text-[10px] font-extrabold uppercase">
            Bulbul v4 · {langLabel}
          </span>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={togglePlay}
          disabled={busy}
          aria-label={playing ? 'Pause Audio' : 'Play Audio'}
          className={`arcade-btn flex shrink-0 items-center justify-center bg-[#FFE866] cursor-pointer disabled:opacity-60 ${
            compact ? 'h-10 w-10' : 'h-12 w-12'
          }`}
        >
          {busy ? (
            <Loader2 className="h-5 w-5 animate-spin" />
          ) : playing ? (
            <Pause className="h-5 w-5 fill-current" />
          ) : (
            <Play className="h-5 w-5 fill-current ml-0.5" />
          )}
        </button>

        <div className="flex-1 min-w-0">
          {/* Waveform */}
          <div
            className={`flex items-center gap-1 ${compact ? 'h-5' : 'h-7'} ${
              playing ? 'wave-playing' : ''
            }`}
            aria-hidden="true"
          >
            {WAVE_BARS.map((h, i) => (
              <span
                key={i}
                style={{
                  height: `${
                    playing
                      ? compact
                        ? Math.round(h * 0.75)
                        : h
                      : Math.max(5, Math.round(h * (compact ? 0.4 : 0.55)))
                  }px`,
                }}
                className="wave-bar w-1.5 flex-1 rounded-full bg-[#111] transition-all"
              />
            ))}
          </div>

          {/* Progress Bar + Timer */}
          <div className="mt-1.5 flex items-center gap-2">
            <button
              type="button"
              onClick={() => seekTo(currentTime - 10)}
              disabled={duration <= 0}
              aria-label="Back 10 seconds"
              title="Back 10 seconds"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border-2 border-[#111] bg-white cursor-pointer disabled:opacity-40"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
            <input
              type="range"
              min={0}
              max={Math.max(1, Math.floor(duration))}
              step={1}
              value={Math.floor(currentTime)}
              disabled={duration <= 0}
              onChange={(e) => seekTo(Number(e.target.value))}
              aria-label="Seek audio"
              style={{ background: `linear-gradient(to right,#FF6B4A ${progressPct}%,#fff ${progressPct}%)` }}
              className="h-2 min-w-0 flex-1 cursor-pointer appearance-none rounded-full border border-[#111] disabled:cursor-default"
            />
            <span className="font-mono text-[11px] font-bold shrink-0">
              {formatTime(currentTime)} / {duration > 0 ? formatTime(duration) : '--:--'}
            </span>
          </div>
        </div>

        {/* Neo-Brutalist Playback Speed Popover (1x / 1.25x / 1.5x / 1.75x / 2x) */}
        <div ref={speedMenuRef} className="relative shrink-0">
          <button
            type="button"
            onClick={() => setSpeedOpen((o) => !o)}
            aria-haspopup="listbox"
            aria-expanded={speedOpen}
            aria-label={`Playback speed ${rate}x`}
            className="flex h-10 items-center gap-1 rounded-xl border-2 border-[#111] bg-white px-2.5 font-mono text-xs font-extrabold cursor-pointer shadow-[2px_2px_0_#111] hover:bg-[#FFE866]"
            title="Playback speed (1x to 2x)"
          >
            <span>{rate}x</span>
            <ChevronDown
              className={`h-3.5 w-3.5 transition-transform ${speedOpen ? 'rotate-180' : ''}`}
            />
          </button>

          {speedOpen && (
            <div
              role="listbox"
              aria-label="Audio playback speed"
              className="absolute right-0 bottom-full mb-2 z-50 w-24 rounded-xl border-[2.5px] border-[#111] bg-white p-1 shadow-[4px_4px_0_#111] space-y-0.5"
            >
              {AUDIO_PLAYBACK_RATES.map((option) => {
                const active = option === rate;
                return (
                  <button
                    key={option}
                    type="button"
                    role="option"
                    aria-selected={active}
                    onClick={() => handleSelectRate(option)}
                    className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 font-mono text-xs font-extrabold cursor-pointer transition ${
                      active
                        ? 'border border-[#111] bg-[#FFE866]'
                        : 'hover:bg-[#FFFDF5]'
                    }`}
                  >
                    <span>{option}x</span>
                    {active && <span className="text-[10px]">✓</span>}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {error && <p className="mt-2 text-xs font-bold text-[#B91C1C]">{error}</p>}
    </div>
  );
}
