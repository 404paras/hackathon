import { useCallback, useEffect, useState } from 'react';
import type { SettingsTab } from '../context/AppContext';

export type StudioTab = 'brief' | 'deepDive' | 'arcade' | 'quiz';

export type AppRoute =
  | { name: 'home' }
  | { name: 'explorePaths' }
  | { name: 'pathDetail'; pathId: string }
  | { name: 'topic'; topicTitle: string; tab: StudioTab }
  | { name: 'settings'; tab: SettingsTab };

function parseLocation(): AppRoute {
  const pathname = window.location.pathname.replace(/\/+$/, '') || '/';
  const search = new URLSearchParams(window.location.search);

  if (pathname === '/paths') {
    return { name: 'explorePaths' };
  }

  if (pathname.startsWith('/paths/')) {
    const rawId = pathname.slice('/paths/'.length);
    if (rawId) {
      try {
        return { name: 'pathDetail', pathId: decodeURIComponent(rawId) };
      } catch {
        return { name: 'pathDetail', pathId: rawId };
      }
    }
    return { name: 'explorePaths' };
  }

  if (pathname.startsWith('/topic/')) {
    const rawTitle = pathname.slice('/topic/'.length);
    if (rawTitle) {
      const rawTab = search.get('tab');
      const tab: StudioTab =
        rawTab === 'deepDive' || rawTab === 'arcade' || rawTab === 'quiz' ? rawTab : 'brief';
      try {
        return { name: 'topic', topicTitle: decodeURIComponent(rawTitle), tab };
      } catch {
        return { name: 'topic', topicTitle: rawTitle, tab };
      }
    }
    return { name: 'home' };
  }

  if (pathname === '/settings') {
    const rawTab = search.get('tab');
    const tab: SettingsTab =
      rawTab === 'experience' || rawTab === 'aiKey' ? rawTab : 'track';
    return { name: 'settings', tab };
  }

  return { name: 'home' };
}

/**
 * Lightweight History API router giving BrainArcade real, bookmarkable URLs
 * (`/`, `/paths`, `/paths/:id`, `/topic/:title[?tab=deepDive|arcade|quiz]`, `/settings`) with native Back/Forward support.
 */
export function useAppRouter() {
  const [route, setRoute] = useState<AppRoute>(() => parseLocation());
  const [internalDepth, setInternalDepth] = useState(0);

  useEffect(() => {
    const onPopState = () => {
      setRoute(parseLocation());
      setInternalDepth((d) => Math.max(0, d - 1));
      window.scrollTo({ top: 0, behavior: 'smooth' });
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigate = useCallback((url: string, replace = false) => {
    const current = window.location.pathname + window.location.search;
    if (current !== url) {
      if (replace) {
        window.history.replaceState({}, '', url);
      } else {
        window.history.pushState({}, '', url);
        setInternalDepth((d) => d + 1);
      }
    }
    setRoute(parseLocation());
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const goHome = useCallback((replace = false) => navigate('/', replace), [navigate]);
  const goExplorePaths = useCallback(() => navigate('/paths'), [navigate]);
  const goPathDetail = useCallback(
    (pathId: string) => navigate(`/paths/${encodeURIComponent(pathId)}`),
    [navigate]
  );
  const goTopic = useCallback(
    (topicTitle: string, tab: StudioTab = 'brief', replace = false) =>
      navigate(
        `/topic/${encodeURIComponent(topicTitle)}${tab === 'brief' ? '' : `?tab=${tab}`}`,
        replace
      ),
    [navigate]
  );
  const goSettings = useCallback(
    (tab: SettingsTab = 'track') =>
      navigate(tab === 'track' ? '/settings' : `/settings?tab=${tab}`),
    [navigate]
  );

  const goBack = useCallback(() => {
    if (internalDepth > 0) {
      window.history.back();
      return;
    }
    // Safe fallback when user landed directly on a deep URL
    if (route.name === 'pathDetail') {
      navigate('/paths', true);
    } else {
      navigate('/', true);
    }
  }, [internalDepth, route.name, navigate]);

  return {
    route,
    canGoBack: route.name !== 'home',
    goHome,
    goExplorePaths,
    goPathDetail,
    goTopic,
    goSettings,
    goBack,
  };
}
