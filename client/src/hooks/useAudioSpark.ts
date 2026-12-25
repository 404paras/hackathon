import { useCallback, useEffect, useRef, useState } from 'react';
import { sarvamApi } from '../services/api/sarvamApi';
import type { SupportedLang } from '../types';

/**
 * Reusable hook managing Sarvam Bulbul v4 Flash MP3 Audio Spark synthesis & playback.
 */
export function useAudioSpark(scriptText: string, languageCode: SupportedLang) {
  const [loading, setLoading] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [rate, setRate] = useState<1 | 1.25>(1);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const cacheRef = useRef<Map<string, string>>(new Map());

  const cacheKey = `${languageCode}::${scriptText.slice(0, 80)}`;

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

  const togglePlay = useCallback(async () => {
    if (!scriptText.trim()) return;
    setError(null);

    if (audioRef.current) {
      if (playing) {
        audioRef.current.pause();
        setPlaying(false);
      } else {
        audioRef.current.playbackRate = rate;
        await audioRef.current.play();
        setPlaying(true);
      }
      return;
    }

    try {
      setLoading(true);
      let objectUrl = cacheRef.current.get(cacheKey);

      if (!objectUrl) {
        const { audioBase64, mimeType } = await sarvamApi.synthesizeAudio(scriptText, languageCode);
        const binary = atob(audioBase64);
        const bytes = new Uint8Array(binary.length);
        for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
        const blob = new Blob([bytes], { type: mimeType || 'audio/mpeg' });
        objectUrl = URL.createObjectURL(blob);
        cacheRef.current.set(cacheKey, objectUrl);
      }

      const audio = new Audio(objectUrl);
      audio.playbackRate = rate;
      audio.onloadedmetadata = () => setDuration(audio.duration || 0);
      audio.ontimeupdate = () => setCurrentTime(audio.currentTime || 0);
      audio.onended = () => {
        setPlaying(false);
        setCurrentTime(0);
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
      setLoading(false);
    }
  }, [cacheKey, languageCode, playing, rate, scriptText]);

  const toggleRate = useCallback(() => {
    setRate((prev) => {
      const next = prev === 1 ? 1.25 : 1;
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
    toggleRate,
  };
}
