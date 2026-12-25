import { Headphones, Loader2, Pause, Play } from 'lucide-react';
import { LANGUAGES } from '../../config/constants';
import { getUi } from '../../config/i18n';
import { useAudioSpark } from '../../hooks/useAudioSpark';
import type { SupportedLang } from '../../types';

interface AudioSparkPlayerProps {
  script: string;
  languageCode: SupportedLang;
  translating?: boolean;
}

const WAVE_BARS = [10, 18, 12, 22, 14, 24, 10, 20, 15, 22, 12, 18, 14, 20];

function formatTime(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${s < 10 ? '0' : ''}${s}`;
}

/**
 * Interactive Sarvam Bulbul v4 Flash Audio Spark player with animated waveform & speed toggle.
 * Blocks playback while translation is in flight so Bulbul NEVER reads a stale English script
 * when a regional Indian language is selected.
 */
export function AudioSparkPlayer({
  script,
  languageCode,
  translating = false,
}: AudioSparkPlayerProps) {
  const { loading, playing, rate, currentTime, duration, error, togglePlay, toggleRate } =
    useAudioSpark(script, languageCode);

  const ui = getUi(languageCode);
  const langLabel = LANGUAGES.find((l) => l.code === languageCode)?.shortLabel ?? 'EN';
  const progressPct = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;
  const busy = loading || translating;

  return (
    <div className="rounded-2xl border-[2.5px] border-[#111] bg-[#DDD6FE] p-4 shadow-[4px_4px_0_#111]">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2 font-display text-sm sm:text-base font-extrabold">
          <Headphones className="h-4 w-4 text-[#6D28D9]" />
          <span>{translating ? ui.preparingAudio : ui.listenAudioSpark}</span>
        </div>
        <span className="rounded-full border-2 border-[#111] bg-white px-2.5 py-0.5 font-mono text-[10px] font-extrabold uppercase">
          Bulbul v4 · {langLabel}
        </span>
      </div>

      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={togglePlay}
          disabled={busy}
          aria-label={playing ? 'Pause Audio Spark' : 'Play Audio Spark'}
          className="arcade-btn flex h-12 w-12 shrink-0 items-center justify-center bg-[#FFE866] cursor-pointer disabled:opacity-60"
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
            className={`flex h-7 items-center gap-1 ${playing ? 'wave-playing' : ''}`}
            aria-hidden="true"
          >
            {WAVE_BARS.map((h, i) => (
              <span
                key={i}
                style={{ height: `${playing ? h : Math.max(6, Math.round(h * 0.55))}px` }}
                className="wave-bar w-1.5 flex-1 rounded-full bg-[#111] transition-all"
              />
            ))}
          </div>

          {/* Progress Bar + Timer */}
          <div className="mt-2 flex items-center gap-2">
            <div className="h-2 flex-1 overflow-hidden rounded-full border border-[#111] bg-white">
              <div
                className="h-full bg-[#FF6B4A] transition-all duration-150"
                style={{ width: `${progressPct}%` }}
              />
            </div>
            <span className="font-mono text-[11px] font-bold shrink-0">
              {formatTime(currentTime)} / {duration > 0 ? formatTime(duration) : '0:45'}
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={toggleRate}
          className="h-10 shrink-0 rounded-xl border-2 border-[#111] bg-white px-2.5 font-mono text-xs font-extrabold cursor-pointer shadow-[2px_2px_0_#111] hover:bg-[#FFE866]"
          title="Playback speed"
        >
          {rate}x
        </button>
      </div>

      {error && <p className="mt-2 text-xs font-bold text-[#B91C1C]">{error}</p>}
    </div>
  );
}
