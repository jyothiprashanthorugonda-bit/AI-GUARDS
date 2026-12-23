import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api, setAuthToken } from '../lib/api';
import type { AppRoute, AuthUser, HealthResponse, VerificationReport } from '../types';

interface AppContextValue {
  user: AuthUser | null;
  theme: 'dark' | 'light';
  route: AppRoute;
  activeReport: VerificationReport | null;
  health: HealthResponse | null;
  authMode: 'login' | 'register';
  isLoadingReport: boolean;
  navigate: (nextRoute: AppRoute, options?: { authMode?: 'login' | 'register' }) => void;
  toggleTheme: () => void;
  setTheme: (next: 'dark' | 'light') => void;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, displayName: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  updateProfile: (payload: { displayName?: string; themePreference?: 'dark' | 'light' }) => Promise<void>;
  setActiveReport: (report: VerificationReport | null) => void;
  openReportById: (reportId: string) => Promise<void>;
  refreshHealth: () => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [theme, setThemeState] = useState<'dark' | 'light'>('dark');
  const [route, setRoute] = useState<AppRoute>('landing');
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [activeReport, setActiveReport] = useState<VerificationReport | null>(null);
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [isLoadingReport, setIsLoadingReport] = useState(false);

  // Sync Tailwind v4 .dark class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [theme]);

  const refreshHealth = useCallback(async () => {
    try {
      const status = await api.health();
      setHealth(status);
    } catch {
      setHealth(null);
    }
  }, []);

  useEffect(() => {
    void refreshHealth();
  }, [refreshHealth]);

  const protectedRoutes = new Set<AppRoute>(['dashboard', 'verify', 'results', 'chat', 'history', 'settings']);

  const navigate = useCallback(
    (nextRoute: AppRoute, options?: { authMode?: 'login' | 'register' }) => {
      if (options?.authMode) {
        setAuthMode(options.authMode);
      }
      if (protectedRoutes.has(nextRoute) && !user) {
        setAuthMode('login');
        setRoute('auth');
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      setRoute(nextRoute);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [user]
  );

  const setTheme = useCallback(
    (next: 'dark' | 'light') => {
      setThemeState(next);
      if (user) {
        void api.updateProfile({ themePreference: next }).then((res) => setUser(res.user)).catch(() => {});
      }
    },
    [user]
  );

  const toggleTheme = useCallback(() => {
    setTheme(theme === 'dark' ? 'light' : 'dark');
  }, [theme, setTheme]);

  const login = useCallback(async (email: string, password: string) => {
    const res = await api.login({ email, password });
    setAuthToken(res.token);
    setUser(res.user);
    setThemeState(res.user.themePreference);
    setRoute('dashboard');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const register = useCallback(async (email: string, displayName: string, password: string) => {
    const res = await api.register({ email, displayName, password });
    setAuthToken(res.token);
    setUser(res.user);
    setThemeState(res.user.themePreference);
    setRoute('dashboard');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const logout = useCallback(async () => {
    try {
      await api.logout();
    } catch {
      // Clear local session regardless.
    }
    setAuthToken(null);
    setUser(null);
    setActiveReport(null);
    setRoute('landing');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const updateProfile = useCallback(
    async (payload: { displayName?: string; themePreference?: 'dark' | 'light' }) => {
      const res = await api.updateProfile(payload);
      setUser(res.user);
      if (payload.themePreference) {
        setThemeState(payload.themePreference);
      }
    },
    []
  );

  const openReportById = useCallback(async (reportId: string) => {
    setIsLoadingReport(true);
    try {
      const res = await api.getReport(reportId);
      setActiveReport(res.report);
      setRoute('results');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } finally {
      setIsLoadingReport(false);
    }
  }, []);

  return (
    <AppContext.Provider
      value={{
        user,
        theme,
        route,
        activeReport,
        health,
        authMode,
        isLoadingReport,
        navigate,
        toggleTheme,
        setTheme,
        login,
        register,
        logout,
        updateProfile,
        setActiveReport,
        openReportById,
        refreshHealth,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
