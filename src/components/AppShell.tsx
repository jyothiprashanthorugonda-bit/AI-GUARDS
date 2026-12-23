import React from 'react';
import {
  FileCheck2,
  FolderOpen,
  Home,
  LayoutGrid,
  MessageSquareText,
  Moon,
  ScanSearch,
  Settings,
  Sun,
  User,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { AppRoute } from '../types';

interface NavItem {
  id: AppRoute;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

const NAV_ITEMS: NavItem[] = [
  { id: 'landing', label: 'Overview', icon: Home },
  { id: 'dashboard', label: 'Dashboard', icon: LayoutGrid },
  { id: 'verify', label: 'Verify Image', icon: ScanSearch },
  { id: 'results', label: 'Report', icon: FileCheck2 },
  { id: 'chat', label: 'AI Chat', icon: MessageSquareText },
  { id: 'history', label: 'History', icon: FolderOpen },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const { user, route, theme, navigate, toggleTheme } = useApp();

  const initials = user?.displayName
    ? user.displayName
        .split(' ')
        .map((p) => p[0])
        .join('')
        .slice(0, 2)
        .toUpperCase()
    : '';

  return (
    <div className="min-h-screen flex flex-col lg:flex-row max-w-[1480px] mx-auto px-3 sm:px-5 lg:px-6 py-3 sm:py-5 gap-4 lg:gap-6">
      {/* Desktop Floating Icon Rail matching reference UI */}
      <aside
        aria-label="Primary navigation"
        className="hidden lg:flex flex-col items-center justify-between w-[74px] shrink-0 glass-rail rounded-[22px] py-4 sticky top-5 h-[calc(100vh-2.5rem)]"
      >
        <div className="flex flex-col items-center gap-3 w-full">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = route === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigate(item.id)}
                title={item.label}
                aria-label={item.label}
                aria-current={active ? 'page' : undefined}
                className={`group relative flex items-center justify-center w-11 h-11 rounded-[14px] transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 cursor-pointer ${
                  active
                    ? 'bg-gradient-to-br from-blue-500 to-cyan-500 text-white shadow-[0_8px_22px_-4px_rgba(59,130,246,0.65)]'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-900/5 dark:hover:bg-white/[0.06]'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="pointer-events-none absolute left-[calc(100%+12px)] z-40 rounded-lg px-2.5 py-1 text-xs font-medium whitespace-nowrap opacity-0 translate-x-1 transition-all duration-150 group-hover:opacity-100 group-hover:translate-x-0 bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900 shadow-lg">
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-col items-center gap-4 w-full pt-4 border-t glass-hairline">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            className="flex flex-col items-center gap-1 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 rounded-lg p-1.5"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            <span className="text-[10px] font-medium whitespace-nowrap">
              {theme === 'dark' ? 'Light' : 'Dark'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => navigate(user ? 'settings' : 'auth')}
            aria-label={user ? 'Open account settings' : 'Sign in'}
            className="flex flex-col items-center gap-1.5 group cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 rounded-xl p-1"
          >
            <div className="w-9 h-9 rounded-full bg-gradient-to-br from-blue-600/30 to-indigo-600/40 border border-slate-300/60 dark:border-white/15 flex items-center justify-center text-xs font-semibold text-slate-900 dark:text-slate-100">
              {initials || <User className="w-4 h-4" />}
            </div>
            <span className="text-[10px] font-medium text-slate-600 dark:text-slate-300 max-w-[60px] truncate">
              {user ? user.displayName.split(' ')[0] : 'Sign In'}
            </span>
          </button>
        </div>
      </aside>

      {/* Mobile Compact Header + Nav (well under 15% viewport height) */}
      <header className="lg:hidden glass-rail rounded-2xl px-3 py-2 flex items-center justify-between gap-2 sticky top-2 z-30">
        <button
          type="button"
          onClick={() => navigate('landing')}
          className="font-display text-sm font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0 px-1.5 cursor-pointer"
        >
          VeritasAI
        </button>

        <nav className="flex items-center gap-1 overflow-x-auto">
          {NAV_ITEMS.filter((i) => i.id !== 'landing').map((item) => {
            const Icon = item.icon;
            const active = route === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigate(item.id)}
                aria-label={item.label}
                className={`flex items-center justify-center w-9 h-9 rounded-xl shrink-0 transition-colors cursor-pointer ${
                  active
                    ? 'bg-gradient-to-br from-blue-500 to-cyan-500 text-white'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-900/5 dark:hover:bg-white/[0.06]'
                }`}
              >
                <Icon className="w-4 h-4" />
              </button>
            );
          })}
          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle theme"
            className="flex items-center justify-center w-9 h-9 rounded-xl shrink-0 text-slate-600 dark:text-slate-400 hover:bg-slate-900/5 dark:hover:bg-white/[0.06] cursor-pointer"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        </nav>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 min-w-0 pb-6">{children}</main>
    </div>
  );
}
