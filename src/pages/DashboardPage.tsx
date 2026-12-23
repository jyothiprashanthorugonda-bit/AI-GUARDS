import { useCallback, useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  AlertTriangle,
  CheckCircle2,
  FileCheck2,
  FolderOpen,
  HelpCircle,
  MessageSquareText,
  Plus,
  RefreshCw,
  ScanSearch,
  Settings,
  ShieldAlert,
  XCircle,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { RadialGauge } from '../components/RadialGauge';
import { useApp } from '../context/AppContext';
import {
  api,
  formatDateCompact,
  formatVerdictLabel,
  getVerdictColorClass,
} from '../lib/api';
import type { DashboardStats } from '../types';

export function DashboardPage() {
  const { user, activeReport, navigate, openReportById, refreshHealth } = useApp();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(timer);
  }, []);

  const loadStats = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await api.getDashboardStats();
      setStats(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load dashboard statistics.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadStats();
  }, [loadStats]);

  const hour = now.getHours();
  const greeting = hour < 12 ? 'Good Morning,' : hour < 17 ? 'Good Afternoon,' : 'Good Evening,';
  const timeText = now.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
  const dateHeader = now.toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' });
  const weekday = now.toLocaleDateString(undefined, { weekday: 'long' });

  const total = stats?.totalAnalyzed ?? 0;
  const truePct = total > 0 ? Math.round(((stats?.trueCount ?? 0) / total) * 100) : 0;
  const avgConfidence = stats?.averageConfidence ?? 0;
  const readiness = stats?.systemReadiness;

  const trendData =
    stats && stats.confidenceTrend.length > 0
      ? stats.confidenceTrend
      : [
          { label: '1', score: 0 },
          { label: '2', score: 0 },
          { label: '3', score: 0 },
        ];

  const weeklyData = stats?.weeklyActivity ?? [
    { day: 'Mon', date: '', count: 0, avgConfidence: 0 },
    { day: 'Tue', date: '', count: 0, avgConfidence: 0 },
    { day: 'Wed', date: '', count: 0, avgConfidence: 0 },
    { day: 'Thu', date: '', count: 0, avgConfidence: 0 },
    { day: 'Fri', date: '', count: 0, avgConfidence: 0 },
    { day: 'Sat', date: '', count: 0, avgConfidence: 0 },
    { day: 'Sun', date: '', count: 0, avgConfidence: 0 },
  ];

  const getVerdictIcon = (verdict: string) => {
    if (verdict === 'TRUE') return <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />;
    if (verdict === 'MISLEADING') return <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0" />;
    if (verdict === 'FALSE') return <XCircle className="w-4 h-4 text-rose-500 shrink-0" />;
    return <HelpCircle className="w-4 h-4 text-slate-400 shrink-0" />;
  };

  if (loading && !stats) {
    return (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {[7, 5, 7, 5, 7, 5].map((span, idx) => (
          <div
            key={idx}
            className={`lg:col-span-${span} h-48 rounded-[22px] glass-card animate-pulse`}
          />
        ))}
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
      className="flex flex-col gap-5"
    >
      {error && (
        <div className="glass-card rounded-2xl px-4 py-3 text-sm text-rose-600 dark:text-rose-400 flex items-center justify-between gap-4">
          <span>{error}</span>
          <button
            type="button"
            onClick={() => void loadStats()}
            className="text-xs font-semibold underline cursor-pointer shrink-0"
          >
            Retry
          </button>
        </div>
      )}

      {/* Row 1: Greeting Sparkline Card + Date & Verdict Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <section className="lg:col-span-7 glass-card-cool rounded-[22px] p-6 flex flex-col justify-between gap-4 min-h-[210px] overflow-hidden">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <p className="text-sm text-slate-500 dark:text-slate-400">{greeting}</p>
              <h1 className="font-display text-3xl font-bold tracking-tight text-slate-900 dark:text-white truncate">
                {user?.displayName || 'Analyst'}
              </h1>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 max-w-sm">
                Verify What You See. Trust What You Share.
              </p>
            </div>
            <span className="font-mono text-xs font-medium tabular-nums text-slate-700 dark:text-slate-200 px-3 py-1.5 rounded-xl bg-slate-900/5 dark:bg-white/[0.06] shrink-0">
              {timeText}
            </span>
          </div>

          <div className="h-[84px] w-full -mx-1">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={trendData} margin={{ top: 8, right: 8, left: 8, bottom: 0 }}>
                <defs>
                  <linearGradient id="sparkFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#38bdf8" stopOpacity={0.35} />
                    <stop offset="100%" stopColor="#2563eb" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <Area
                  type="monotone"
                  dataKey="score"
                  stroke="#38bdf8"
                  strokeWidth={2.5}
                  fill="url(#sparkFill)"
                  dot={total > 0 ? { r: 3, fill: '#38bdf8', strokeWidth: 0 } : false}
                  activeDot={{ r: 5, fill: '#e0f2fe' }}
                  isAnimationActive={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="lg:col-span-5 glass-card-cool rounded-[22px] p-6 flex flex-col justify-between gap-4 min-h-[210px]">
          <div>
            <p className="font-display text-lg font-semibold text-slate-900 dark:text-white">
              {dateHeader}
            </p>
            <p className="text-sm text-slate-500 dark:text-slate-400">{weekday}</p>
          </div>

          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-sky-500/15 flex items-center justify-center text-sky-500 shrink-0">
              <ShieldAlert className="w-6 h-6" />
            </div>
            <div>
              <div className="font-display text-4xl font-bold tracking-tight text-slate-900 dark:text-white tabular-nums leading-none">
                {total}
              </div>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Total analyzed images
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs tabular-nums text-slate-600 dark:text-slate-300 border-t glass-hairline pt-3">
            <span>
              True: <strong className="text-emerald-600 dark:text-emerald-400">{stats?.trueCount ?? 0}</strong>
            </span>
            <span aria-hidden="true">·</span>
            <span>
              Misleading:{' '}
              <strong className="text-amber-600 dark:text-amber-400">{stats?.misleadingCount ?? 0}</strong>
            </span>
            <span aria-hidden="true">·</span>
            <span>
              False: <strong className="text-rose-600 dark:text-rose-400">{stats?.falseCount ?? 0}</strong>
            </span>
            <span aria-hidden="true">·</span>
            <span>
              Insufficient: <strong>{stats?.insufficientCount ?? 0}</strong>
            </span>
          </div>
        </section>
      </div>

      {/* Row 2: Verdict Rate Ring + Warm Verification CTA Ring */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <section className="lg:col-span-7 glass-card rounded-[22px] p-6 flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Verified Rate
            </h2>
            <span className="text-xs text-slate-500 dark:text-slate-400">All time</span>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
            <div className="flex flex-col gap-5">
              <div>
                <div className="font-display text-5xl font-bold tracking-tight text-slate-900 dark:text-white tabular-nums leading-none">
                  {truePct}%
                </div>
                <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
                  {total === 0
                    ? 'No images verified yet'
                    : `${stats?.trueCount ?? 0} of ${total} classified True`}
                </p>
              </div>
              <div className="flex items-center gap-8">
                <div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Flagged</p>
                  <p className="mt-0.5 font-display text-xl font-semibold text-slate-900 dark:text-white tabular-nums">
                    {(stats?.misleadingCount ?? 0) + (stats?.falseCount ?? 0)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Insufficient</p>
                  <p className="mt-0.5 font-display text-xl font-semibold text-slate-900 dark:text-white tabular-nums">
                    {stats?.insufficientCount ?? 0}
                  </p>
                </div>
              </div>
            </div>

            <RadialGauge value={truePct} size={142} strokeWidth={11} variant="cool" />
          </div>
        </section>

        <section className="lg:col-span-5 glass-card-warm rounded-[22px] p-6 flex flex-col items-center justify-between gap-4 text-center">
          <div className="w-full flex items-center justify-between">
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Avg. Confidence
            </h2>
            <span className="text-xs text-slate-500 dark:text-slate-400">Heuristic</span>
          </div>

          <RadialGauge
            value={avgConfidence}
            size={136}
            strokeWidth={10}
            variant="warm"
            centerLabel={total > 0 ? `${avgConfidence}%` : 'Ready'}
            subLabel={total > 0 ? 'Evidence Score' : 'Upload to start'}
          />

          <button
            type="button"
            onClick={() => navigate('verify')}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-xs font-semibold text-white bg-gradient-to-r from-blue-600/90 to-indigo-500/90 hover:from-blue-500 hover:to-indigo-400 transition-all shadow-[0_8px_20px_-6px_rgba(79,70,229,0.6)] cursor-pointer whitespace-nowrap"
          >
            <ScanSearch className="w-3.5 h-3.5" />
            Verify New Image
          </button>
        </section>
      </div>

      {/* Row 3: Recent Verifications List + Confidence Trend Curve */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <section className="lg:col-span-7 glass-card rounded-[22px] p-6 flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Recent Verifications
            </h2>
            <button
              type="button"
              onClick={() => navigate('verify')}
              aria-label="New verification"
              className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-900/5 dark:hover:bg-white/[0.07] transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>

          {!stats || stats.recentReports.length === 0 ? (
            <div className="py-10 flex flex-col items-center justify-center text-center gap-3">
              <p className="text-sm text-slate-600 dark:text-slate-400">
                Your verified images and explainable reports will appear here.
              </p>
              <button
                type="button"
                onClick={() => navigate('verify')}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-white bg-gradient-to-r from-blue-600 to-cyan-500 cursor-pointer"
              >
                Analyze First Image
              </button>
            </div>
          ) : (
            <div className="divide-y glass-hairline">
              {stats.recentReports.map((item) => (
                <button
                  key={item.verificationId}
                  type="button"
                  onClick={() => void openReportById(item.verificationId)}
                  className="w-full py-3 flex items-center justify-between gap-4 text-left hover:bg-slate-900/[0.03] dark:hover:bg-white/[0.03] rounded-lg px-2 -mx-2 transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {getVerdictIcon(item.verdict)}
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                        {item.caption || item.originalFilename}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                        {item.verificationId} · {item.confidenceScore}% confidence
                      </p>
                    </div>
                  </div>
                  <span className={`text-xs font-semibold whitespace-nowrap shrink-0 ${getVerdictColorClass(item.verdict)}`}>
                    {formatVerdictLabel(item.verdict)}
                  </span>
                </button>
              ))}
            </div>
          )}
        </section>

        <section className="lg:col-span-5 glass-card-warm rounded-[22px] p-6 flex flex-col justify-between gap-4">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Confidence Trend
            </h2>
            <p className="mt-0.5 text-sm font-medium text-sky-600 dark:text-sky-400">
              {total > 0
                ? `${avgConfidence >= 70 ? 'Well Supported' : avgConfidence >= 45 ? 'Mixed Signals' : 'Cautious'}`
                : 'Awaiting Data'}
            </p>
          </div>

          <div className="h-[110px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={trendData} margin={{ top: 8, right: 6, left: 6, bottom: 0 }}>
                <defs>
                  <linearGradient id="moodStroke" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stopColor="#38bdf8" />
                    <stop offset="55%" stopColor="#6366f1" />
                    <stop offset="100%" stopColor="#f59e0b" />
                  </linearGradient>
                  <linearGradient id="moodFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#6366f1" stopOpacity={0.22} />
                    <stop offset="100%" stopColor="#6366f1" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <YAxis domain={[0, 100]} hide />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'rgba(15, 23, 42, 0.92)',
                    border: '1px solid rgba(148, 163, 184, 0.2)',
                    borderRadius: '10px',
                    fontSize: '12px',
                    color: '#f8fafc',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="score"
                  stroke="url(#moodStroke)"
                  strokeWidth={2.5}
                  fill="url(#moodFill)"
                  isAnimationActive={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-500 dark:text-slate-400">Discrepancies tracked</span>
            <span className="font-medium text-emerald-600 dark:text-emerald-400 tabular-nums">
              {stats ? `${stats.misleadingCount + stats.falseCount} flagged` : '0 flagged'}
            </span>
          </div>
        </section>
      </div>

      {/* Row 4: Weekly Activity Capsule Bars + Quick Shortcuts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <section className="lg:col-span-7 glass-card rounded-[22px] p-6 flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Weekly Activity
            </h2>
            <span className="text-xs text-slate-500 dark:text-slate-400">Last 7 days</span>
          </div>

          <div className="h-[190px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={weeklyData} margin={{ top: 12, right: 8, left: -24, bottom: 0 }}>
                <defs>
                  <linearGradient id="barGlow" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#38bdf8" />
                    <stop offset="100%" stopColor="#2563eb" />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.08)" vertical={false} />
                <XAxis
                  dataKey="day"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#94a3b8', fontSize: 12 }}
                />
                <YAxis
                  allowDecimals={false}
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#64748b', fontSize: 11 }}
                />
                <Tooltip
                  cursor={{ fill: 'rgba(56, 189, 248, 0.06)' }}
                  contentStyle={{
                    backgroundColor: 'rgba(15, 23, 42, 0.94)',
                    border: '1px solid rgba(148, 163, 184, 0.2)',
                    borderRadius: '10px',
                    fontSize: '12px',
                    color: '#f8fafc',
                  }}
                />
                <Bar
                  dataKey="count"
                  name="Verifications"
                  fill="url(#barGlow)"
                  radius={[8, 8, 8, 8]}
                  barSize={14}
                  isAnimationActive={false}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="lg:col-span-5 glass-card-warm rounded-[22px] p-6 flex flex-col gap-4">
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            Shortcuts
          </h2>

          <div className="grid grid-cols-3 gap-3 flex-1">
            {[
              { label: 'Verify', icon: ScanSearch, action: () => navigate('verify') },
              { label: 'History', icon: FolderOpen, action: () => navigate('history') },
              {
                label: 'Report',
                icon: FileCheck2,
                action: () =>
                  activeReport
                    ? navigate('results')
                    : stats?.recentReports[0]
                      ? void openReportById(stats.recentReports[0].verificationId)
                      : navigate('verify'),
              },
              { label: 'AI Chat', icon: MessageSquareText, action: () => navigate('chat') },
              { label: 'Settings', icon: Settings, action: () => navigate('settings') },
              {
                label: 'Refresh',
                icon: RefreshCw,
                action: () => {
                  void loadStats();
                  void refreshHealth();
                },
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.label}
                  type="button"
                  onClick={item.action}
                  className="flex flex-col items-center justify-center gap-2 rounded-2xl p-3.5 bg-slate-900/[0.04] dark:bg-white/[0.05] hover:bg-slate-900/[0.08] dark:hover:bg-white/[0.09] transition-colors cursor-pointer text-slate-700 dark:text-slate-200"
                >
                  <Icon className="w-5 h-5" />
                  <span className="text-[11px] font-medium whitespace-nowrap">{item.label}</span>
                </button>
              );
            })}
          </div>
        </section>
      </div>

      {/* Row 5: Report Archive Timeline + System Readiness */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <section className="lg:col-span-7 glass-card rounded-[22px] p-6 flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Report Timeline
            </h2>
            <button
              type="button"
              onClick={() => navigate('history')}
              className="text-xs font-medium text-sky-600 dark:text-sky-400 hover:underline cursor-pointer"
            >
              View All
            </button>
          </div>

          {!stats || stats.recentReports.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400 py-4">
              Completed verification reports are archived chronologically in your history.
            </p>
          ) : (
            <div className="divide-y glass-hairline">
              {stats.recentReports.slice(0, 3).map((rep) => {
                const { day, month } = formatDateCompact(rep.createdAt);
                return (
                  <button
                    key={rep.verificationId}
                    type="button"
                    onClick={() => void openReportById(rep.verificationId)}
                    className="w-full py-3 flex items-center justify-between gap-4 text-left hover:bg-slate-900/[0.03] dark:hover:bg-white/[0.03] rounded-lg px-2 -mx-2 transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-4 min-w-0">
                      <div className="w-10 text-center shrink-0 tabular-nums">
                        <div className="font-display text-sm font-bold text-slate-900 dark:text-white leading-tight">
                          {day}
                        </div>
                        <div className="text-[10px] font-medium text-slate-500 dark:text-slate-400">
                          {month}
                        </div>
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                          {rep.originalFilename}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                          {rep.caption}
                        </p>
                      </div>
                    </div>
                    <span className={`text-xs font-medium whitespace-nowrap shrink-0 ${getVerdictColorClass(rep.verdict)}`}>
                      {formatVerdictLabel(rep.verdict)}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        <section className="lg:col-span-5 glass-card-cool rounded-[22px] p-6 flex flex-col justify-between gap-5">
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            Engine Readiness
          </h2>

          <div className="flex justify-center">
            <RadialGauge
              value={readiness?.readinessPercent ?? 0}
              size={112}
              strokeWidth={8}
              variant="status"
              centerLabel={`${readiness?.readinessPercent ?? 0}%`}
              subLabel={(readiness?.readinessPercent ?? 0) === 100 ? 'Ready' : 'Partial'}
            />
          </div>

          <div className="flex flex-col gap-3 text-xs">
            {[
              { label: 'EXIF Engine', value: readiness?.exifEngineReady ? 100 : 0 },
              { label: 'Vision & OCR', value: readiness?.visionEngineReady ? 100 : 0 },
              { label: 'Web Grounding', value: readiness?.searchGroundingReady ? 100 : 0 },
            ].map((bar) => (
              <div key={bar.label} className="grid grid-cols-12 items-center gap-3">
                <span className="col-span-4 text-slate-600 dark:text-slate-300 whitespace-nowrap">
                  {bar.label}
                </span>
                <div className="col-span-6 h-1.5 rounded-full bg-slate-300/60 dark:bg-slate-800 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-sky-400 to-blue-600 transition-all duration-500"
                    style={{ width: `${bar.value}%` }}
                  />
                </div>
                <span className="col-span-2 text-right font-mono tabular-nums text-slate-700 dark:text-slate-200">
                  {bar.value}%
                </span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </motion.div>
  );
}
