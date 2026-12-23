import React, { useEffect, useState } from 'react';
import { ArrowLeft, Lock, Mail, Moon, ShieldCheck, Sun, User } from 'lucide-react';
import { useApp } from '../context/AppContext';

export function AuthPage() {
  const { authMode, theme, login, register, navigate, toggleTheme } = useApp();
  const [mode, setMode] = useState<'login' | 'register'>(authMode);
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setMode(authMode);
    setError(null);
  }, [authMode]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError('Please enter a valid email address.');
      return;
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }
    if (mode === 'register') {
      if (displayName.trim().length < 2) {
        setError('Please enter your display name (at least 2 characters).');
        return;
      }
      if (password !== confirmPassword) {
        setError('Passwords do not match.');
        return;
      }
    }

    setSubmitting(true);
    try {
      if (mode === 'login') {
        await login(trimmedEmail, password);
      } else {
        await register(trimmedEmail, displayName.trim(), password);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col justify-between max-w-[1160px] mx-auto px-5 py-6">
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={() => navigate('landing')}
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to VeritasAI
        </button>

        <button
          type="button"
          onClick={toggleTheme}
          aria-label="Toggle theme"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white glass-card px-3 py-1.5 rounded-xl cursor-pointer"
        >
          {theme === 'dark' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
          <span>{theme === 'dark' ? 'Light' : 'Dark'}</span>
        </button>
      </div>

      <div className="my-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        <div className="lg:col-span-6 hidden lg:flex flex-col gap-5 pr-6">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-blue-500 to-cyan-500 flex items-center justify-center text-white shadow-[0_10px_28px_-6px_rgba(59,130,246,0.7)]">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <h1 className="font-display text-4xl font-bold tracking-tight text-slate-900 dark:text-white text-balance">
            Private analyst workspace for multimodal verification
          </h1>
          <p className="text-base text-slate-600 dark:text-slate-300 leading-relaxed max-w-lg">
            Your uploaded images, extracted EXIF metadata, evidence citations, and historical reports
            are isolated strictly to your authenticated account inside the VeritasAI SQLite vault.
          </p>
          <div className="pt-4 divide-y glass-hairline text-sm text-slate-600 dark:text-slate-300 max-w-md">
            <div className="py-2.5 flex items-center justify-between">
              <span>Password security</span>
              <span className="font-mono text-xs text-slate-900 dark:text-slate-100">Scrypt + Salt</span>
            </div>
            <div className="py-2.5 flex items-center justify-between">
              <span>Session storage</span>
              <span className="font-mono text-xs text-slate-900 dark:text-slate-100">In-Memory Bearer</span>
            </div>
            <div className="py-2.5 flex items-center justify-between">
              <span>Report isolation</span>
              <span className="font-mono text-xs text-slate-900 dark:text-slate-100">Owner-Verified</span>
            </div>
          </div>
        </div>

        <div className="lg:col-span-6 max-w-md w-full mx-auto glass-card-cool rounded-[24px] p-6 sm:p-8">
          <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-200/70 dark:bg-slate-900/70 mb-6">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError(null);
              }}
              className={`flex-1 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                mode === 'login'
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError(null);
              }}
              className={`flex-1 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                mode === 'register'
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Create Account
            </button>
          </div>

          <h2 className="font-display text-2xl font-semibold text-slate-900 dark:text-white">
            {mode === 'login' ? 'Welcome back' : 'Create analyst account'}
          </h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            {mode === 'login'
              ? 'Sign in to access your verification workspace and saved reports.'
              : 'Register to analyze images and store explainable evidence reports.'}
          </p>

          <form onSubmit={handleSubmit} className="mt-6 flex flex-col gap-4" noValidate>
            {mode === 'register' && (
              <div className="flex flex-col gap-1.5">
                <label htmlFor="displayName" className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  Display name
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="displayName"
                    type="text"
                    autoComplete="name"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="Alex Rivera"
                    className="w-full pl-10 pr-3.5 py-2.5 rounded-xl text-sm bg-white/80 dark:bg-slate-950/60 border glass-hairline text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500"
                    required
                  />
                </div>
              </div>
            )}

            <div className="flex flex-col gap-1.5">
              <label htmlFor="email" className="text-xs font-medium text-slate-700 dark:text-slate-300">
                Email address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="analyst@example.com"
                  className="w-full pl-10 pr-3.5 py-2.5 rounded-xl text-sm bg-white/80 dark:bg-slate-950/60 border glass-hairline text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500"
                  required
                />
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="password" className="text-xs font-medium text-slate-700 dark:text-slate-300">
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="password"
                  type="password"
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 8 characters"
                  className="w-full pl-10 pr-3.5 py-2.5 rounded-xl text-sm bg-white/80 dark:bg-slate-950/60 border glass-hairline text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500"
                  required
                />
              </div>
            </div>

            {mode === 'register' && (
              <div className="flex flex-col gap-1.5">
                <label htmlFor="confirmPassword" className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  Confirm password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="confirmPassword"
                    type="password"
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Repeat password"
                    className="w-full pl-10 pr-3.5 py-2.5 rounded-xl text-sm bg-white/80 dark:bg-slate-950/60 border glass-hairline text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500"
                    required
                  />
                </div>
              </div>
            )}

            {error && (
              <p role="alert" className="text-xs font-medium text-rose-600 dark:text-rose-400 py-1">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="mt-1 w-full py-2.5 px-4 rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-blue-600 to-cyan-500 hover:from-blue-500 hover:to-cyan-400 disabled:opacity-60 transition-all shadow-[0_8px_24px_-8px_rgba(37,99,235,0.7)] cursor-pointer"
            >
              {submitting
                ? mode === 'login'
                  ? 'Signing in...'
                  : 'Creating account...'
                : mode === 'login'
                  ? 'Sign In'
                  : 'Create Account'}
            </button>
          </form>
        </div>
      </div>

      <p className="text-center text-xs text-slate-500 dark:text-slate-400">
        VeritasAI · Protected multimodal verification workspace
      </p>
    </div>
  );
}
