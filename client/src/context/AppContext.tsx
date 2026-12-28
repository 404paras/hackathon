import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import type { McqCountOption } from '../config/constants';
import { authApi } from '../services/api/authApi';
import { dashboardApi } from '../services/api/dashboardApi';
import type { DashboardData, QueryUnderstandingResult, SupportedLang, User } from '../types';

export type SettingsTab = 'track' | 'experience' | 'aiKey';

export interface ByokStatus {
  configured: boolean;
  hint: string | null;
  keyHashPrefix: string | null;
}

interface ToastMessage {
  id: number;
  text: string;
  tone: 'info' | 'success' | 'error';
}

const DEFAULT_MCQ_STORAGE_KEY = 'brainarcade_default_mcq_count';

function readInitialMcqCount(): McqCountOption {
  try {
    const raw = Number(window.localStorage.getItem(DEFAULT_MCQ_STORAGE_KEY));
    if (raw === 3 || raw === 5 || raw === 7 || raw === 10) return raw;
  } catch {
    // Ignore storage access errors
  }
  return 3;
}

interface AppContextValue {
  user: User | null;
  dashboard: DashboardData | null;
  dashboardError: string | null;
  hydrating: boolean;
  regeneratingPaths: boolean;
  byokStatus: ByokStatus;
  aiUnavailableMessage: string | null;
  defaultMcqCount: McqCountOption;
  lastQueryUnderstanding: QueryUnderstandingResult | null;
  setLastQueryUnderstanding: (result: QueryUnderstandingResult | null) => void;
  rehydrateSession: () => Promise<void>;
  setDefaultMcqCount: (count: McqCountOption) => void;
  setByokStatus: (status: ByokStatus) => void;
  refreshByokStatus: () => Promise<void>;
  dismissAiUnavailable: () => void;
  setSessionUser: (user: User) => void;
  refreshDashboard: (userId?: string) => Promise<void>;
  regenerateLearningPaths: () => Promise<void>;
  changeLanguage: (lang: SupportedLang) => Promise<void>;
  switchLearningPath: (pathId: string) => Promise<void>;
  logout: () => void;
  showToast: (text: string, tone?: 'info' | 'success' | 'error') => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [dashboard, setDashboard] = useState<DashboardData | null>(null);
  const [dashboardError, setDashboardError] = useState<string | null>(null);
  const [hydrating, setHydrating] = useState(true);
  const [regeneratingPaths, setRegeneratingPaths] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const [byokStatus, setByokStatus] = useState<ByokStatus>({
    configured: false,
    hint: null,
    keyHashPrefix: null,
  });
  const [aiUnavailableMessage, setAiUnavailableMessage] = useState<string | null>(null);
  const [defaultMcqCount, setDefaultMcqCountState] = useState<McqCountOption>(readInitialMcqCount);
  const [lastQueryUnderstanding, setLastQueryUnderstanding] =
    useState<QueryUnderstandingResult | null>(null);

  const setDefaultMcqCount = useCallback((count: McqCountOption) => {
    setDefaultMcqCountState(count);
    try {
      window.localStorage.setItem(DEFAULT_MCQ_STORAGE_KEY, String(count));
    } catch {
      // Ignore storage access errors
    }
  }, []);

  const dismissAiUnavailable = useCallback(() => {
    setAiUnavailableMessage(null);
  }, []);

  const showToast = useCallback((text: string, tone: 'info' | 'success' | 'error' = 'info') => {
    const id = Date.now();
    setToast({ id, text, tone });
    window.setTimeout(() => {
      setToast((curr) => (curr?.id === id ? null : curr));
    }, tone === 'error' ? 6000 : 3600);
  }, []);

  const refreshByokStatus = useCallback(async () => {
    try {
      const status = await authApi.getSarvamKeyStatus();
      setByokStatus(status);
    } catch {
      // Ignore when unauthenticated
    }
  }, []);

  const refreshDashboard = useCallback(
    async (explicitUserId?: string) => {
      const targetId = explicitUserId || user?.id;
      if (!targetId) return;
      try {
        const data = await dashboardApi.getDashboard(targetId);
        setDashboard(data);
        setUser(data.user);
        setDashboardError(null);
      } catch (err) {
        setDashboardError(err instanceof Error ? err.message : 'Could not load your dashboard.');
        throw err;
      }
    },
    [user?.id]
  );

  const regenerateLearningPaths = useCallback(async () => {
    if (!user) return;
    try {
      setRegeneratingPaths(true);
      const data = await dashboardApi.regeneratePaths(user.id);
      setDashboard(data);
      setUser(data.user);
      showToast('Generated 3 fresh Learning Paths for your current preferences!', 'success');
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Could not generate new learning paths',
        'error'
      );
    } finally {
      setRegeneratingPaths(false);
    }
  }, [user, showToast]);

  const setSessionUser = useCallback((nextUser: User) => {
    setUser(nextUser);
    void authApi
      .getSarvamKeyStatus()
      .then(setByokStatus)
      .catch(() => {});
  }, []);

  const changeLanguage = useCallback(
    async (lang: SupportedLang) => {
      if (!user) return;
      setUser((prev) => (prev ? { ...prev, preferredLang: lang } : prev));
      try {
        const { user: updated } = await authApi.updateProfile(user.id, { preferredLang: lang });
        setUser(updated);
      } catch {
        showToast('Could not save language preference', 'error');
      }
    },
    [user, showToast]
  );

  const switchLearningPath = useCallback(
    async (pathId: string) => {
      if (!user) return;
      try {
        const { user: updated } = await authApi.switchLearningPath(pathId);
        setUser(updated);
        const data = await dashboardApi.getDashboard(updated.id);
        setDashboard(data);
        setUser(data.user);
        showToast(`Activated "${data.learningPath.title}"! Ready to learn.`, 'success');
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Could not activate learning path', 'error');
      }
    },
    [user, showToast]
  );

  const logout = useCallback(() => {
    void authApi.logout().catch(() => {});
    setUser(null);
    setDashboard(null);
    setDashboardError(null);
    setByokStatus({ configured: false, hint: null, keyHashPrefix: null });
    setAiUnavailableMessage(null);
    if (window.location.pathname !== '/') {
      window.history.replaceState({}, '', '/');
    }
  }, []);

  // Listen for upstream AI outage / rate-limit events from any API call
  useEffect(() => {
    const handler = (event: Event) => {
      const detail = (event as CustomEvent<{ message?: string }>).detail;
      setAiUnavailableMessage(
        detail?.message ||
          'Sarvam AI is temporarily unavailable on the default server key. You can add your own Sarvam API key in Settings!'
      );
    };
    window.addEventListener('brainarcade:ai-unavailable', handler);
    return () => window.removeEventListener('brainarcade:ai-unavailable', handler);
  }, []);

  // Any API call that returns 401 while signed in means the session cookie expired.
  useEffect(() => {
    if (!user) return;
    const handler = () => {
      logout();
      showToast('Your session expired. Please sign in again.', 'error');
    };
    window.addEventListener('brainarcade:session-expired', handler);
    return () => window.removeEventListener('brainarcade:session-expired', handler);
  }, [user, logout, showToast]);

  const rehydrateSession = useCallback(async () => {
    try {
      const { user: sessionUser } = await authApi.me();
      setUser(sessionUser);
      const [data, keyStatus] = await Promise.all([
        dashboardApi.getDashboard(sessionUser.id).catch((err: unknown) => {
          setDashboardError(err instanceof Error ? err.message : 'Could not load your dashboard.');
          return null;
        }),
        authApi.getSarvamKeyStatus().catch(() => ({
          configured: false,
          hint: null,
          keyHashPrefix: null,
        })),
      ]);
      if (data) {
        setDashboard(data);
        setUser(data.user);
      }
      setByokStatus(keyStatus);
    } catch {
      // No active session cookie — stay on Onboarding cleanly
    }
  }, []);

  // Hydrate securely from the server-verified HttpOnly session cookie
  useEffect(() => {
    let cancelled = false;
    rehydrateSession().finally(() => {
      if (!cancelled) setHydrating(false);
    });

    return () => {
      cancelled = true;
    };
  }, [rehydrateSession]);

  return (
    <AppContext.Provider
      value={{
        user,
        dashboard,
        dashboardError,
        hydrating,
        regeneratingPaths,
        byokStatus,
        aiUnavailableMessage,
        defaultMcqCount,
        lastQueryUnderstanding,
        setLastQueryUnderstanding,
        rehydrateSession,
        setDefaultMcqCount,
        setByokStatus,
        refreshByokStatus,
        dismissAiUnavailable,
        setSessionUser,
        refreshDashboard,
        regenerateLearningPaths,
        changeLanguage,
        switchLearningPath,
        logout,
        showToast,
      }}
    >
      {children}
      {toast && (
        <div className="fixed bottom-4 left-1/2 z-[100] w-[calc(100%-2rem)] max-w-md -translate-x-1/2">
          <div
            role={toast.tone === 'error' ? 'alert' : 'status'}
            className={`arcade-card-sm px-4 py-3 text-sm font-bold text-center ${
              toast.tone === 'error'
                ? 'bg-[#FFE1D9]'
                : toast.tone === 'success'
                  ? 'bg-[#A7F3D0]'
                  : 'bg-[#FFE866]'
            }`}
          >
            {toast.text}
          </div>
        </div>
      )}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
