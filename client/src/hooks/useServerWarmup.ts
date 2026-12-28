import { useEffect, useState } from 'react';

const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');
const WAKE_BANNER_DELAY_MS = 3000;
const POLL_INTERVAL_MS = 2500;
const ATTEMPT_TIMEOUT_MS = 12000;

export interface ServerWarmupState {
  /** True when /api/health has not responded within 3s (e.g., Render free-tier cold start). */
  waking: boolean;
  /** True once /api/health responds with 200 OK. */
  ready: boolean;
  /** True if the server had to wake up before becoming ready (used to re-hydrate session). */
  recoveredFromColdStart: boolean;
  /** Seconds elapsed while waiting for /api/health. */
  elapsedSec: number;
}

/**
 * Pings `/api/health` on mount and surfaces a friendly warm-up state whenever
 * the backend takes >3s to respond (Render free-tier cold starts).
 */
export function useServerWarmup(): ServerWarmupState {
  const [waking, setWaking] = useState(false);
  const [ready, setReady] = useState(false);
  const [recoveredFromColdStart, setRecoveredFromColdStart] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);

  useEffect(() => {
    let cancelled = false;
    let wokeBannerShown = false;
    const startedAt = Date.now();

    const bannerTimer = window.setTimeout(() => {
      if (!cancelled) {
        wokeBannerShown = true;
        setWaking(true);
      }
    }, WAKE_BANNER_DELAY_MS);

    const tickTimer = window.setInterval(() => {
      if (!cancelled && wokeBannerShown) {
        setElapsedSec(Math.max(1, Math.round((Date.now() - startedAt) / 1000)));
      }
    }, 1000);

    async function probeOnce(): Promise<boolean> {
      const controller = new AbortController();
      const timeout = window.setTimeout(() => controller.abort(), ATTEMPT_TIMEOUT_MS);
      try {
        const res = await fetch(`${API_BASE}/api/health`, {
          method: 'GET',
          cache: 'no-store',
          signal: controller.signal,
        });
        return res.ok;
      } catch {
        return false;
      } finally {
        window.clearTimeout(timeout);
      }
    }

    async function loop() {
      while (!cancelled) {
        const ok = await probeOnce();
        if (cancelled) return;
        if (ok) {
          window.clearTimeout(bannerTimer);
          window.clearInterval(tickTimer);
          setWaking(false);
          setReady(true);
          if (wokeBannerShown) {
            setRecoveredFromColdStart(true);
          }
          return;
        }
        await new Promise((resolve) => window.setTimeout(resolve, POLL_INTERVAL_MS));
      }
    }

    void loop();

    return () => {
      cancelled = true;
      window.clearTimeout(bannerTimer);
      window.clearInterval(tickTimer);
    };
  }, []);

  return { waking, ready, recoveredFromColdStart, elapsedSec };
}
