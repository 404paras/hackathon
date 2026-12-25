import { useCallback, useEffect, useRef, useState } from 'react';

const SFX_STORAGE_KEY = 'brainarcade_sfx_muted';

/** Lazy singleton Web Audio context (created only after a user gesture). */
let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  if (!audioCtx) audioCtx = new Ctor();
  if (audioCtx.state === 'suspended') void audioCtx.resume();
  return audioCtx;
}

type SfxKind = 'tap' | 'correct' | 'wrong' | 'win';

interface SfxSpec {
  freqs: number[];
  durationMs: number;
  type: OscillatorType;
  stepMs: number;
}

const SFX_SPECS: Record<SfxKind, SfxSpec> = {
  tap: { freqs: [520], durationMs: 70, type: 'square', stepMs: 0 },
  correct: { freqs: [660, 880], durationMs: 200, type: 'square', stepMs: 90 },
  wrong: { freqs: [220, 160], durationMs: 240, type: 'sawtooth', stepMs: 110 },
  win: { freqs: [523, 659, 784, 1047], durationMs: 520, type: 'square', stepMs: 115 },
};

/** Play a tiny synthesized arcade blip — zero audio assets required. */
function playSpec(kind: SfxKind, volume: number): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  const spec = SFX_SPECS[kind];

  spec.freqs.forEach((freq, idx) => {
    const startAt = ctx.currentTime + (idx * spec.stepMs) / 1000;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = spec.type;
    osc.frequency.setValueAtTime(freq, startAt);
    gain.gain.setValueAtTime(0.0001, startAt);
    gain.gain.exponentialRampToValueAtTime(volume, startAt + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, startAt + spec.durationMs / 1000);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(startAt);
    osc.stop(startAt + spec.durationMs / 1000 + 0.05);
  });
}

interface UseGameSfxResult {
  playTap: () => void;
  playCorrect: () => void;
  playWrong: () => void;
  playWin: () => void;
  muted: boolean;
  toggleMute: () => void;
}

/**
 * Synthesized arcade sound effects (Web Audio oscillators — no asset files),
 * with a persisted mute toggle. Respects `prefers-reduced-motion` by
 * defaulting to muted for users who ask for reduced motion.
 */
export function useGameSfx(): UseGameSfxResult {
  const [muted, setMuted] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true;
    const stored = window.localStorage.getItem(SFX_STORAGE_KEY);
    if (stored !== null) return stored === '1';
    return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  });
  const mutedRef = useRef(muted);
  mutedRef.current = muted;

  const play = useCallback((kind: SfxKind) => {
    if (mutedRef.current) return;
    try {
      playSpec(kind, kind === 'tap' ? 0.05 : 0.09);
    } catch {
      // Audio is a nice-to-have — never let it break gameplay.
    }
  }, []);

  const toggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(SFX_STORAGE_KEY, next ? '1' : '0');
      } catch {
        // localStorage may be unavailable (private mode) — ignore.
      }
      return next;
    });
  }, []);

  useEffect(() => {
    // No cleanup needed: the shared AudioContext is reused app-wide.
  }, []);

  return {
    playTap: useCallback(() => play('tap'), [play]),
    playCorrect: useCallback(() => play('correct'), [play]),
    playWrong: useCallback(() => play('wrong'), [play]),
    playWin: useCallback(() => play('win'), [play]),
    muted,
    toggleMute,
  };
}
