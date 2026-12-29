import { useCallback, useEffect, useRef, useState } from 'react';
import { sarvamApi } from '../services/api/sarvamApi';
import type { SupportedLang } from '../types';

export const AUDIO_PLAYBACK_RATES = [1, 1.25, 1.5, 1.75, 2] as const;
export type AudioPlaybackRate = (typeof AUDIO_PLAYBACK_RATES)[number];

export interface UseAudioSparkOptions {
  /** Called cleanly whenever an audio clip finishes playing naturally. */
  onEnded?: () => void;
  /** Changing this non-null key triggers automatic synthesis/playback for the current script. */
  autoPlayKey?: string | null;
  /** When true, pre-synthesizes and buffers the MP3 immediately on mount/change so Play is instant. */
  preload?: boolean;
}

// Module-scoped bounded LRU Blob URL cache + in-flight deduplication so switching Studio tabs
// never discards synthesized clips and clicking Play mid-preload awaits the same request.
const MAX_AUDIO_CACHE = 24;
const audioUrlCache = new Map<string, string>();
const audioInflight = new Map<string, Promise<string>>();

function setBoundedAudioUrl(key: string, url: string) {
  if (audioUrlCache.has(key)) audioUrlCache.delete(key);
  audioUrlCache.set(key, url);
  while (audioUrlCache.size > MAX_AUDIO_CACHE) {
    const oldestKey = audioUrlCache.keys().next().value;
    if (oldestKey === undefined) break;
    const oldestUrl = audioUrlCache.get(oldestKey);
    audioUrlCache.delete(oldestKey);
    if (oldestUrl) URL.revokeObjectURL(oldestUrl);
  }
}

/** Cut long scripts at the last sentence end before `max` so narration never stops mid-word. */
function clipAtSentence(text: string, max: number): string {
  if (text.length <= max) return text;
  const head = text.slice(0, max);
  const end = Math.max(head.lastIndexOf('. '), head.lastIndexOf('? '), head.lastIndexOf('! '), head.lastIndexOf('। '));
  return end > max * 0.5 ? head.slice(0, end + 1) : head;
}

async function resolveAudioUrl(
  trimmed: string,
  languageCode: SupportedLang,
  cacheKey: string
): Promise<string> {
  const cached = audioUrlCache.get(cacheKey);
  if (cached) {
    // Refresh LRU recency
    audioUrlCache.delete(cacheKey);
    audioUrlCache.set(cacheKey, cached);
    return cached;
  }

  const inflight = audioInflight.get(cacheKey);
  if (inflight) return inflight;

  const task = sarvamApi
    .synthesizeAudio(clipAtSentence(trimmed, 2150), languageCode)
    .then(({ audioBase64, mimeType }) => {
      const binary = atob(audioBase64);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
      const blob = new Blob([bytes], { type: mimeType || 'audio/mpeg' });
      const objectUrl = URL.createObjectURL(blob);
      setBoundedAudioUrl(cacheKey, objectUrl);
      return objectUrl;
    })
    .finally(() => {
      audioInflight.delete(cacheKey);
    });

  audioInflight.set(cacheKey, task);
  return task;
}

/**
 * Reusable hook managing Sarvam Bulbul v4 Flash MP3 Audio synthesis & playback
 * with background preloading, module-level caching, and 1x–2x playback speed control.
 */
export function useAudioSpark(
  scriptText: string,
  languageCode: SupportedLang,
  options?: UseAudioSparkOptions
) {
  const [loading, setLoading] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [rate, setRate] = useState<AudioPlaybackRate>(1);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioKeyRef = useRef<string | null>(null);
  const playPendingRef = useRef(false);
  const onEndedRef = useRef(options?.onEnded);
  const rateRef = useRef<AudioPlaybackRate>(rate);

  onEndedRef.current = options?.onEnded;
  rateRef.current = rate;

  const preload = Boolean(options?.preload);
  const trimmed = scriptText.trim();
  const cacheKey = `${languageCode}::${trimmed.length}::${trimmed.slice(0, 48)}::${trimmed.slice(-48)}`;

  const attachAudio = useCallback((objectUrl: string, key: string): HTMLAudioElement => {
    if (audioRef.current && audioKeyRef.current === key) {
      return audioRef.current;
    }
    if (audioRef.current) {
      audioRef.current.pause();
    }
    const audio = new Audio(objectUrl);
    audio.preload = 'auto';
    audio.playbackRate = rateRef.current;
    audio.onloadedmetadata = () => setDuration(audio.duration || 0);
    audio.ontimeupdate = () => setCurrentTime(audio.currentTime || 0);
    audio.onended = () => {
      setPlaying(false);
      setCurrentTime(0);
      onEndedRef.current?.();
    };
    audio.onerror = () => {
      setError('Could not play audio clip. Tap retry.');
      setPlaying(false);
    };
    audioRef.current = audio;
    audioKeyRef.current = key;
    return audio;
  }, []);

  // Reset playback whenever the script or selected language changes
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
      audioKeyRef.current = null;
    }
    setPlaying(false);
    setCurrentTime(0);
    setDuration(0);
    setError(null);
  }, [cacheKey]);

  // Pause audio on unmount (keep Blob URLs alive in the module LRU cache!)
  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
        audioKeyRef.current = null;
      }
    };
  }, []);

  // Background preload: fetch & buffer MP3 as soon as the visible script settles
  useEffect(() => {
    if (!preload || !trimmed) return;
    let cancelled = false;

    const alreadyCached = audioUrlCache.get(cacheKey);
    if (alreadyCached) {
      attachAudio(alreadyCached, cacheKey);
      return;
    }

    setLoading(true);
    resolveAudioUrl(trimmed, languageCode, cacheKey)
      .then((objectUrl) => {
        if (!cancelled) {
          attachAudio(objectUrl, cacheKey);
        }
      })
      .catch(() => {
        // Stay silent on background preload failure; user can still tap Play to retry with error feedback
      })
      .finally(() => {
        if (!cancelled && !playPendingRef.current) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [preload, trimmed, languageCode, cacheKey, attachAudio]);

  const startPlayback = useCallback(async () => {
    if (!trimmed || playPendingRef.current) return;
    setError(null);

    if (audioRef.current && audioKeyRef.current === cacheKey) {
      audioRef.current.playbackRate = rateRef.current;
      await audioRef.current.play();
      setPlaying(true);
      return;
    }

    try {
      playPendingRef.current = true;
      setLoading(true);
      const objectUrl = await resolveAudioUrl(trimmed, languageCode, cacheKey);
      const audio = attachAudio(objectUrl, cacheKey);
      audio.playbackRate = rateRef.current;
      await audio.play();
      setPlaying(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Audio generation failed');
    } finally {
      playPendingRef.current = false;
      setLoading(false);
    }
  }, [cacheKey, languageCode, trimmed, attachAudio]);

  // Optional auto-play trigger (used by Deep Dive Auto-Next Step mode)
  const lastAutoKeyRef = useRef<string | null>(null);
  useEffect(() => {
    const key = options?.autoPlayKey ?? null;
    if (!key || key === lastAutoKeyRef.current) return;
    lastAutoKeyRef.current = key;
    void startPlayback();
  }, [options?.autoPlayKey, startPlayback]);

  const togglePlay = useCallback(async () => {
    if (!trimmed) return;
    if (audioRef.current && playing) {
      audioRef.current.pause();
      setPlaying(false);
      return;
    }
    await startPlayback();
  }, [playing, startPlayback, trimmed]);

  const seekTo = useCallback((sec: number) => {
    const a = audioRef.current;
    if (!a) return;
    a.currentTime = Math.max(0, Math.min(sec, a.duration || sec));
    setCurrentTime(a.currentTime);
  }, []);

  const setPlaybackRate = useCallback((next: AudioPlaybackRate) => {
    setRate(next);
    rateRef.current = next;
    if (audioRef.current) {
      audioRef.current.playbackRate = next;
    }
  }, []);

  const toggleRate = useCallback(() => {
    setRate((prev) => {
      const idx = AUDIO_PLAYBACK_RATES.indexOf(prev);
      const next = AUDIO_PLAYBACK_RATES[(idx + 1) % AUDIO_PLAYBACK_RATES.length];
      rateRef.current = next;
      if (audioRef.current) audioRef.current.playbackRate = next;
      return next;
    });
  }, []);

  return {
    loading,
    playing,
    rate,
    currentTime,
    duration,
    error,
    togglePlay,
    seekTo,
    toggleRate,
    setPlaybackRate,
  };
}
