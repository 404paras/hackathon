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
}

/** Cut long scripts at the last sentence end before `max` so narration never stops mid-word. */
function clipAtSentence(text: string, max: number): string {
  if (text.length <= max) return text;
  const head = text.slice(0, max);
  const end = Math.max(head.lastIndexOf('. '), head.lastIndexOf('? '), head.lastIndexOf('! '), head.lastIndexOf('। '));
  return end > max * 0.5 ? head.slice(0, end + 1) : head;
}

/**
 * Reusable hook managing Sarvam Bulbul v4 Flash MP3 Audio synthesis & playback
 * with live 1x / 1.25x / 1.5x / 1.75x / 2x playback speed control.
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
  const cacheRef = useRef<Map<string, string>>(new Map());
  const loadingRef = useRef(false);
  const onEndedRef = useRef(options?.onEnded);
  const rateRef = useRef<AudioPlaybackRate>(rate);

  onEndedRef.current = options?.onEnded;
  rateRef.current = rate;

  const trimmed = scriptText.trim();
  const cacheKey = `${languageCode}::${trimmed.length}::${trimmed.slice(0, 48)}::${trimmed.slice(-48)}`;

  // Reset playback whenever the script or selected language changes
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
    setPlaying(false);
    setCurrentTime(0);
    setDuration(0);
    setError(null);
  }, [cacheKey]);

  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
      }
      for (const url of cacheRef.current.values()) {
        URL.revokeObjectURL(url);
      }
      cacheRef.current.clear();
    };
  }, []);

  const startPlayback = useCallback(async () => {
    if (!trimmed || loadingRef.current) return; // double-tap while synthesizing must not fire a 2nd request
    setError(null);

    if (audioRef.current) {
      audioRef.current.playbackRate = rateRef.current;
      await audioRef.current.play();
      setPlaying(true);
      return;
    }

    try {
      loadingRef.current = true;
      setLoading(true);
      let objectUrl = cacheRef.current.get(cacheKey);

      if (!objectUrl) {
        const { audioBase64, mimeType } = await sarvamApi.synthesizeAudio(
          clipAtSentence(trimmed, 2150),
          languageCode
        );
        const binary = atob(audioBase64);
        const bytes = new Uint8Array(binary.length);
        for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
        const blob = new Blob([bytes], { type: mimeType || 'audio/mpeg' });
        objectUrl = URL.createObjectURL(blob);
        cacheRef.current.set(cacheKey, objectUrl);
      }

      const audio = new Audio(objectUrl);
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
      await audio.play();
      setPlaying(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Audio generation failed');
    } finally {
      loadingRef.current = false;
      setLoading(false);
    }
  }, [cacheKey, languageCode, trimmed]);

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
