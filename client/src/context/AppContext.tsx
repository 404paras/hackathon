import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { authApi } from '../services/api/authApi';
import { dashboardApi } from '../services/api/dashboardApi';
import type { DashboardData, SupportedLang, User } from '../types';

const STORAGE_USER_ID = 'brainarcade_user_id';

interface ToastMessage {
  id: number;
  text: string;
  tone: 'info' | 'success' | 'error';
}

interface AppContextValue {
  user: User | null;
  dashboard: DashboardData | null;
  hydrating: boolean;
  setSessionUser: (user: User) => void;
  refreshDashboard: (userId?: string) => Promise<void>;
  changeLanguage: (lang: SupportedLang) => Promise<void>;
  logout: () => void;
  showToast: (text: string, tone?: 'info' | 'success' | 'error') => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [dashboard, setDashboard] = useState<DashboardData | null>(null);
  const [hydrating, setHydrating] = useState(true);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const showToast = useCallback((text: string, tone: 'info' | 'success' | 'error' = 'info') => {
    const id = Date.now();
    setToast({ id, text, tone });
    window.setTimeout(() => {
      setToast((curr) => (curr?.id === id ? null : curr));
    }, 3600);
  }, []);

  const refreshDashboard = useCallback(
    async (explicitUserId?: string) => {
      const targetId = explicitUserId || user?.id || localStorage.getItem(STORAGE_USER_ID);
      if (!targetId) return;
      const data = await dashboardApi.getDashboard(targetId);
      setDashboard(data);
      setUser(data.user);
    },
    [user?.id]
  );

  const setSessionUser = useCallback((nextUser: User) => {
    localStorage.setItem(STORAGE_USER_ID, nextUser.id);
    setUser(nextUser);
  }, []);

  const changeLanguage = useCallback(
    async (lang: SupportedLang) => {
      if (!user) return;
      // Optimistic update so UI feels instant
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

  const logout = useCallback(() => {
    localStorage.removeItem(STORAGE_USER_ID);
    setUser(null);
    setDashboard(null);
  }, []);

  useEffect(() => {
    const savedId = localStorage.getItem(STORAGE_USER_ID);
    if (!savedId) {
      setHydrating(false);
      return;
    }
    dashboardApi
      .getDashboard(savedId)
      .then((data) => {
        setDashboard(data);
        setUser(data.user);
      })
      .catch(() => {
        localStorage.removeItem(STORAGE_USER_ID);
      })
      .finally(() => setHydrating(false));
  }, []);

  return (
    <AppContext.Provider
      value={{
        user,
        dashboard,
        hydrating,
        setSessionUser,
        refreshDashboard,
        changeLanguage,
        logout,
        showToast,
      }}
    >
      {children}
      {toast && (
        <div className="fixed bottom-4 left-1/2 z-[100] w-[calc(100%-2rem)] max-w-md -translate-x-1/2">
          <div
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
