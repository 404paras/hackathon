import { useCallback, useEffect, useRef, useState } from 'react';

interface UseCountdownOptions {
  /** Total seconds to count down from. */
  seconds: number;
  /** Whether the countdown is actively running. */
  running: boolean;
  /** Called exactly once when the timer reaches zero. */
  onExpire?: () => void;
}

interface UseCountdownResult {
  /** Seconds remaining (never negative). */
  remaining: number;
  /** True when less than 25% of the time is left (urgency styling). */
  isUrgent: boolean;
  /** Restart the countdown from the original duration. */
  reset: () => void;
}

/**
 * Simple wall-clock countdown hook for arcade cabinets.
 * Uses timestamp math (not interval counting) so background-tab throttling
 * never grants extra time.
 */
export function useCountdown({ seconds, running, onExpire }: UseCountdownOptions): UseCountdownResult {
  const [remaining, setRemaining] = useState(seconds);
  const expiryRef = useRef<number>(Date.now() + seconds * 1000);
  const expireRef = useRef<(() => void) | undefined>(onExpire);

  expireRef.current = onExpire;

  const reset = useCallback(() => {
    expiryRef.current = Date.now() + seconds * 1000;
    setRemaining(seconds);
  }, [seconds]);

  useEffect(() => {
    setRemaining(seconds);
    expiryRef.current = Date.now() + seconds * 1000;
  }, [seconds]);

  useEffect(() => {
    if (!running) return;

    const tick = () => {
      const next = Math.max(0, Math.round((expiryRef.current - Date.now()) / 1000));
      setRemaining(next);
      if (next <= 0) {
        expireRef.current?.();
      }
    };

    tick();
    const interval = window.setInterval(tick, 250);
    return () => window.clearInterval(interval);
  }, [running, reset]);

  return { remaining, isUrgent: running && remaining <= Math.max(5, Math.round(seconds * 0.25)), reset };
}
