import { motion } from 'framer-motion';
import { ScanSearch } from 'lucide-react';
import { VerificationChat } from '../components/VerificationChat';
import { useApp } from '../context/AppContext';

export function ChatPage() {
  const { activeReport, navigate } = useApp();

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
            AI Verification Chat
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
            Verify claims, ask follow-up questions about your latest report, or check how to validate media sources.
          </p>
        </div>

        <button
          type="button"
          onClick={() => navigate('verify')}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold text-white bg-gradient-to-r from-blue-600 to-cyan-500 cursor-pointer whitespace-nowrap self-start sm:self-auto"
        >
          <ScanSearch className="w-3.5 h-3.5" />
          Verify Image
        </button>
      </div>

      <VerificationChat report={activeReport} />
    </motion.div>
  );
}
