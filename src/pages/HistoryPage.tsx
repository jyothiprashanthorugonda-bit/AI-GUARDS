import { useCallback, useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Eye, ScanSearch, Search, Trash2 } from 'lucide-react';
import { AuthImage } from '../components/AuthImage';
import { useApp } from '../context/AppContext';
import {
  api,
  formatDateShort,
  formatVerdictLabel,
  getSeverityColorClass,
  getVerdictColorClass,
} from '../lib/api';
import type { HistoryRow } from '../types';

const VERDICT_FILTERS = [
  { key: 'ALL', label: 'All' },
  { key: 'TRUE', label: 'True' },
  { key: 'MISLEADING', label: 'Misleading' },
  { key: 'FALSE', label: 'False' },
];

export function HistoryPage() {
  const { navigate, openReportById } = useApp();
  const [reports, setReports] = useState<HistoryRow[]>([]);
  const [search, setSearch] = useState('');
  const [verdictFilter, setVerdictFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const loadHistory = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.getHistory({ q: search.trim(), verdict: verdictFilter });
      setReports(res.reports);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load verification history.');
    } finally {
      setLoading(false);
    }
  }, [search, verdictFilter]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadHistory();
    }, 180);
    return () => clearTimeout(timer);
  }, [loadHistory]);

  const handleDelete = async (verificationId: string) => {
    setDeletingId(verificationId);
    setError(null);
    try {
      await api.deleteReport(verificationId);
      setReports((prev) => prev.filter((r) => r.verificationId !== verificationId));
      setConfirmDeleteId(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete report.');
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
      className="flex flex-col gap-5"
    >
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
            Verification History
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
            Search, filter, inspect, or remove previously analyzed reports saved to your account.
          </p>
        </div>
        <button
          type="button"
          onClick={() => navigate('verify')}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold text-white bg-gradient-to-r from-blue-600 to-cyan-500 cursor-pointer whitespace-nowrap self-start sm:self-auto"
        >
          <ScanSearch className="w-3.5 h-3.5" />
          New Verification
        </button>
      </div>

      {/* Search + Segmented Verdict Filter */}
      <section className="glass-card rounded-[22px] p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search captions, filenames, or report IDs..."
            className="w-full pl-10 pr-3.5 py-2 rounded-xl text-sm bg-white/80 dark:bg-slate-950/60 border glass-hairline text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500"
          />
        </div>

        <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-200/70 dark:bg-slate-900/70 overflow-x-auto">
          {VERDICT_FILTERS.map((f) => (
            <button
              key={f.key}
              type="button"
              onClick={() => setVerdictFilter(f.key)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                verdictFilter === f.key
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </section>

      {error && (
        <p role="alert" className="text-xs font-medium text-rose-600 dark:text-rose-400 px-1">
          {error}
        </p>
      )}

      {/* Results List */}
      <section className="glass-card rounded-[22px] p-4 sm:p-6">
        {loading && reports.length === 0 ? (
          <div className="flex flex-col gap-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-16 rounded-xl bg-slate-200/50 dark:bg-slate-800/40 animate-pulse" />
            ))}
          </div>
        ) : reports.length === 0 ? (
          <div className="py-12 flex flex-col items-center justify-center text-center gap-3">
            <p className="text-sm text-slate-600 dark:text-slate-400">
              {search || verdictFilter !== 'ALL'
                ? 'No reports match your current search or verdict filter.'
                : 'No verification reports have been saved yet.'}
            </p>
            <button
              type="button"
              onClick={() => navigate('verify')}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-white bg-gradient-to-r from-blue-600 to-cyan-500 cursor-pointer"
            >
              Verify Your First Image
            </button>
          </div>
        ) : (
          <div className="divide-y glass-hairline">
            {reports.map((rep) => (
              <div
                key={rep.verificationId}
                className="py-4 flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="flex items-center gap-4 min-w-0">
                  <div className="w-16 h-12 rounded-xl overflow-hidden bg-slate-950/50 shrink-0">
                    <AuthImage
                      src={rep.previewUrl}
                      alt={rep.originalFilename}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                      {rep.caption || rep.originalFilename}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                      <span className="font-mono">{rep.verificationId}</span>
                      {' · '}
                      {formatDateShort(rep.createdAt)}
                      {' · '}
                      {rep.originalFilename}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between md:justify-end gap-4 shrink-0">
                  <div className="text-left md:text-right text-xs tabular-nums">
                    <p className={`font-semibold ${getVerdictColorClass(rep.verdict)}`}>
                      {formatVerdictLabel(rep.verdict)}
                    </p>
                    <p className="text-slate-500 dark:text-slate-400">
                      {rep.confidenceScore}% ·{' '}
                      <span className={getSeverityColorClass(rep.severity)}>{rep.severity}</span>
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => void openReportById(rep.verificationId)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-900/5 dark:bg-white/[0.07] text-slate-800 dark:text-slate-100 hover:bg-slate-900/10 dark:hover:bg-white/[0.12] cursor-pointer whitespace-nowrap"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      Open
                    </button>

                    {confirmDeleteId === rep.verificationId ? (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={deletingId === rep.verificationId}
                          onClick={() => void handleDelete(rep.verificationId)}
                          className="px-2.5 py-1.5 rounded-lg text-xs font-semibold text-white bg-rose-600 hover:bg-rose-500 disabled:opacity-50 cursor-pointer"
                        >
                          {deletingId === rep.verificationId ? 'Removing...' : 'Confirm'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-900/5 dark:hover:bg-white/[0.06] cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(rep.verificationId)}
                        aria-label={`Delete report ${rep.verificationId}`}
                        className="p-1.5 rounded-lg text-slate-500 hover:text-rose-500 hover:bg-rose-500/10 transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </motion.div>
  );
}
