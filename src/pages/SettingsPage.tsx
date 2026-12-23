import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Check, LogOut, Moon, Sun, User } from 'lucide-react';
import { useApp } from '../context/AppContext';

export function SettingsPage() {
  const { user, theme, health, setTheme, updateProfile, logout } = useApp();
  const [displayName, setDisplayName] = useState(user?.displayName || '');
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavedMsg(null);
    setErrorMsg(null);
    const trimmed = displayName.trim();
    if (trimmed.length < 2) {
      setErrorMsg('Display name must be at least 2 characters.');
      return;
    }

    setSaving(true);
    try {
      await updateProfile({ displayName: trimmed, themePreference: theme });
      setSavedMsg('Profile preferences saved.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to save profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
      className="flex flex-col gap-5 max-w-4xl"
    >
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
          Settings
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
          Manage your analyst profile, appearance preference, and session controls.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <section className="lg:col-span-7 glass-card rounded-[22px] p-6 flex flex-col gap-5">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-blue-500/15 flex items-center justify-center text-sky-500">
              <User className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                User Profile
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{user?.email}</p>
            </div>
          </div>

          <form onSubmit={handleSave} className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="settings-name" className="text-xs font-medium text-slate-700 dark:text-slate-300">
                Display name
              </label>
              <input
                id="settings-name"
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="w-full rounded-xl px-3.5 py-2.5 text-sm bg-white/80 dark:bg-slate-950/60 border glass-hairline text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <span className="text-xs font-medium text-slate-700 dark:text-slate-300">Email address</span>
              <p className="text-sm text-slate-600 dark:text-slate-400 px-3.5 py-2.5 rounded-xl bg-slate-900/[0.04] dark:bg-white/[0.04]">
                {user?.email}
              </p>
            </div>

            {errorMsg && <p className="text-xs font-medium text-rose-600 dark:text-rose-400">{errorMsg}</p>}
            {savedMsg && (
              <p className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-600 dark:text-emerald-400">
                <Check className="w-3.5 h-3.5" />
                {savedMsg}
              </p>
            )}

            <button
              type="submit"
              disabled={saving}
              className="self-start px-5 py-2.5 rounded-xl text-xs font-semibold text-white bg-gradient-to-r from-blue-600 to-cyan-500 hover:from-blue-500 hover:to-cyan-400 disabled:opacity-50 cursor-pointer"
            >
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </form>
        </section>

        <div className="lg:col-span-5 flex flex-col gap-5">
          <section className="glass-card-cool rounded-[22px] p-6 flex flex-col gap-4">
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Appearance
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-300">
              Choose between the ambient dark obsidian workspace and high-contrast light canvas.
            </p>
            <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-slate-200/70 dark:bg-slate-900/70">
              <button
                type="button"
                onClick={() => setTheme('dark')}
                className={`inline-flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  theme === 'dark'
                    ? 'bg-slate-800 text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                }`}
              >
                <Moon className="w-3.5 h-3.5" />
                Dark
              </button>
              <button
                type="button"
                onClick={() => setTheme('light')}
                className={`inline-flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  theme === 'light'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-white'
                }`}
              >
                <Sun className="w-3.5 h-3.5" />
                Light
              </button>
            </div>
          </section>

          <section className="glass-card-warm rounded-[22px] p-6 flex flex-col gap-4">
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Backend Modules
            </h2>
            <div className="divide-y glass-hairline text-xs">
              <div className="py-2 flex justify-between">
                <span className="text-slate-500 dark:text-slate-400">Database</span>
                <span className="font-mono text-slate-900 dark:text-slate-100">
                  {health?.database || 'checking'}
                </span>
              </div>
              <div className="py-2 flex justify-between">
                <span className="text-slate-500 dark:text-slate-400">EXIF Forensics</span>
                <span className="font-mono text-slate-900 dark:text-slate-100">
                  {health?.engines.exifMetadata || 'checking'}
                </span>
              </div>
              <div className="py-2 flex justify-between">
                <span className="text-slate-500 dark:text-slate-400">Vision &amp; Grounding</span>
                <span className="font-mono text-slate-900 dark:text-slate-100">
                  {health?.engines.multimodalVision || 'checking'}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => void logout()}
              className="mt-2 inline-flex items-center justify-center gap-2 w-full py-2.5 px-4 rounded-xl text-xs font-semibold text-rose-600 dark:text-rose-400 bg-rose-500/10 hover:bg-rose-500/15 transition-colors cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign Out
            </button>
          </section>
        </div>
      </div>
    </motion.div>
  );
}
