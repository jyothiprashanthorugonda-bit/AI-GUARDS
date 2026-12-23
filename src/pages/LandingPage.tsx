import { motion } from 'framer-motion';
import {
  ArrowRight,
  Camera,
  FileSearch,
  Globe,
  Moon,
  Scale,
  ScanEye,
  ShieldCheck,
  Sun,
} from 'lucide-react';
import { useApp } from '../context/AppContext';

const PIPELINE_STEPS = [
  {
    index: '01',
    title: 'Metadata & Image Forensics',
    description:
      'Extracts camera make, model, capture timestamps, editing software signatures, SHA-256 hash, binary dimensions, and GPS coordinates with reverse geocoding.',
    icon: Camera,
  },
  {
    index: '02',
    title: 'Computer Vision & OCR',
    description:
      'Identifies objects, architectural landmarks, scene lighting, embedded on-image text, and visual cues indicating manipulation or synthetic generation risk.',
    icon: ScanEye,
  },
  {
    index: '03',
    title: 'NLP Claims & Web Evidence',
    description:
      'Parses factual claims, people, locations, organizations, and relative dates, then runs live web search grounding with transparent publisher credibility scoring.',
    icon: Globe,
  },
  {
    index: '04',
    title: 'Multimodal Verdict Engine',
    description:
      'Cross-checks temporal, geographical, contextual, and source discrepancies to classify True, Misleading, False, or Insufficient Evidence with clear rationale.',
    icon: Scale,
  },
];

const STACK_GROUPS = [
  {
    label: 'Frontend Interface',
    items: 'React 19 · TypeScript · Tailwind CSS v4 · Framer Motion · Recharts · Lucide Icons',
  },
  {
    label: 'Backend & Persistence',
    items: 'Express Full-Stack API · Node Built-in SQLite (WAL) · Parameterized Queries · Scrypt Auth',
  },
  {
    label: 'Forensics & Multimodal AI',
    items: 'exifr Metadata · Binary Header Parser · @google/genai Interactions API · Search Grounding',
  },
  {
    label: 'Verification Safeguards',
    items: 'Magic-Byte Validation · 10 MB Upload Limit · Path Confinement · Source Credibility Rubric',
  },
];

const TEAM_MODULES = [
  { member: 'Member 1', area: 'Frontend UI, Bento Dashboard & Dual Themes' },
  { member: 'Member 2', area: 'Backend API, SQLite Schema & Authentication' },
  { member: 'Member 3', area: 'EXIF Metadata, Geolocation & Vision/OCR' },
  { member: 'Member 4', area: 'NLP Claim Extraction & Web Evidence Retrieval' },
  { member: 'Member 5', area: 'Multimodal Reasoning, Verdict Engine & Testing' },
];

export function LandingPage() {
  const { user, theme, navigate, toggleTheme } = useApp();

  return (
    <div className="min-h-screen max-w-[1260px] mx-auto px-5 sm:px-8 py-5 flex flex-col gap-16">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="flex items-center justify-between gap-8 py-3 border-b glass-hairline">
        <button
          type="button"
          onClick={() => navigate('landing')}
          className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0 cursor-pointer"
        >
          VeritasAI
        </button>

        <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600 dark:text-slate-300">
          <a href="#pipeline" className="hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0">
            Pipeline
          </a>
          <a href="#verdicts" className="hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0">
            Verdicts
          </a>
          <a href="#architecture" className="hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0">
            Architecture
          </a>
          <a href="#team" className="hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0">
            Modules
          </a>
        </nav>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => navigate(user ? 'dashboard' : 'auth', { authMode: 'login' })}
            className="px-4 py-2 text-xs font-semibold rounded-xl text-white bg-gradient-to-r from-blue-600 to-cyan-500 hover:from-blue-500 hover:to-cyan-400 transition-all shadow-[0_6px_20px_-6px_rgba(37,99,235,0.65)] whitespace-nowrap shrink-0 cursor-pointer"
          >
            {user ? 'Open Dashboard' : 'Sign In'}
          </button>
        </div>
      </header>

      {/* Hero Split */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
          className="lg:col-span-6 flex flex-col justify-center gap-6"
        >
          <p className="text-sm font-medium text-sky-600 dark:text-sky-400">
            Multimodal Image Verification Platform
          </p>

          <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight text-slate-900 dark:text-white leading-[1.08] text-balance">
            Verify What You See. Trust What You Share.
          </h1>

          <p className="text-base leading-relaxed text-slate-600 dark:text-slate-300 max-w-xl">
            VeritasAI investigates manipulated visuals, outdated photographs, and misleading captions by
            combining EXIF forensics, computer vision, OCR, NLP claim extraction, and live web-grounded
            evidence into one explainable report.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => navigate(user ? 'verify' : 'auth', { authMode: 'register' })}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-blue-600 to-cyan-500 hover:from-blue-500 hover:to-cyan-400 transition-all shadow-[0_8px_26px_-8px_rgba(37,99,235,0.75)] whitespace-nowrap shrink-0 cursor-pointer"
            >
              Start Verifying
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => navigate(user ? 'dashboard' : 'auth', { authMode: 'login' })}
              className="px-5 py-2.5 rounded-xl text-sm font-medium glass-card text-slate-800 dark:text-slate-200 hover:bg-white/90 dark:hover:bg-white/[0.08] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {user ? 'View Dashboard' : 'Analyst Sign In'}
            </button>
          </div>

          <div className="pt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-500 dark:text-slate-400 border-t glass-hairline">
            <span>JPG, PNG, WebP up to 10 MB</span>
            <span aria-hidden="true">·</span>
            <span>Real EXIF &amp; GPS extraction</span>
            <span aria-hidden="true">·</span>
            <span>True / Misleading / False verdicts + AI chat</span>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
          className="lg:col-span-6 relative rounded-[24px] overflow-hidden glass-card min-h-[320px] lg:min-h-[420px]"
        >
          <img
            src="/src/assets/images/hero_verification_scene_1798015191765.jpg"
            alt="Research analyst reviewing visual verification data inside a modern glass workspace at dusk"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/25 to-transparent flex flex-col justify-end p-6 sm:p-7">
            <p className="text-xs font-medium text-sky-300">Evidence-Based Multimodal Pipeline</p>
            <p className="mt-1 font-display text-lg sm:text-xl font-semibold text-white text-balance">
              Every verdict traces directly to extracted metadata, visual observations, and retrieved web sources.
            </p>
          </div>
        </motion.div>
      </section>

      {/* Four-Stage Verification Pipeline */}
      <section id="pipeline" className="flex flex-col gap-6">
        <div className="max-w-2xl">
          <h2 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900 dark:text-white">
            How VeritasAI verifies an image
          </h2>
          <p className="mt-2 text-sm sm:text-base text-slate-600 dark:text-slate-300">
            Rather than trusting black-box guesses, each upload passes through four auditable inspection stages.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          {PIPELINE_STEPS.map((step) => {
            const Icon = step.icon;
            return (
              <div key={step.index} className="glass-card rounded-[20px] p-6 flex flex-col gap-4">
                <div className="flex items-center justify-between">
                  <div className="w-10 h-10 rounded-xl bg-blue-500/10 dark:bg-blue-500/15 flex items-center justify-center text-blue-600 dark:text-sky-400">
                    <Icon className="w-5 h-5" />
                  </div>
                  <span className="font-mono text-xs font-medium text-slate-400 tabular-nums">
                    {step.index}
                  </span>
                </div>
                <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                  {step.title}
                </h3>
                <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                  {step.description}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Verdicts + Illustrative Visuals */}
      <section id="verdicts" className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-7 glass-card-cool rounded-[22px] p-6 sm:p-8 flex flex-col justify-between gap-6">
          <div>
            <h2 className="font-display text-2xl font-semibold tracking-tight text-slate-900 dark:text-white">
              Decisive, explainable verdicts
            </h2>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
              Every analyzed image is classified as True, Misleading, or False—with full transparency on confidence, metadata limitations, and follow-up AI verification chat.
            </p>
          </div>

          <div className="divide-y glass-hairline">
            <div className="py-4 flex flex-col sm:flex-row sm:items-baseline gap-1 sm:gap-6">
              <span className="w-32 shrink-0 text-sm font-semibold text-emerald-600 dark:text-emerald-400">
                True
              </span>
              <span className="text-sm text-slate-600 dark:text-slate-300">
                Visual content, OCR text, EXIF metadata, and available evidence align with the claim without material contradictions or manipulation cues.
              </span>
            </div>
            <div className="py-4 flex flex-col sm:flex-row sm:items-baseline gap-1 sm:gap-6">
              <span className="w-32 shrink-0 text-sm font-semibold text-amber-600 dark:text-amber-400">
                Misleading
              </span>
              <span className="text-sm text-slate-600 dark:text-slate-300">
                Authentic or plausible visual presented with wrong date, wrong location, outdated context, exaggerated framing, or noticeable editing indicators.
              </span>
            </div>
            <div className="py-4 flex flex-col sm:flex-row sm:items-baseline gap-1 sm:gap-6">
              <span className="w-32 shrink-0 text-sm font-semibold text-rose-600 dark:text-rose-400">
                False
              </span>
              <span className="text-sm text-slate-600 dark:text-slate-300">
                Visual inspection, embedded text, metadata anomalies, or external evidence clearly contradict the central claim.
              </span>
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 grid grid-rows-2 gap-5">
          <div className="relative rounded-[20px] overflow-hidden glass-card min-h-[180px]">
            <img
              src="/src/assets/images/sample_city_bridge_1798015192601.jpg"
              alt="Illustrative urban suspension bridge photograph for landmark and context verification"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/20 to-transparent p-5 flex flex-col justify-end">
              <span className="text-xs text-sky-300">Geolocation &amp; Landmark Check</span>
              <span className="text-sm font-medium text-white">
                Compares GPS coordinates and skyline architecture against claimed city
              </span>
            </div>
          </div>

          <div className="relative rounded-[20px] overflow-hidden glass-card min-h-[180px]">
            <img
              src="/src/assets/images/sample_archive_camera_1798015193864.jpg"
              alt="Optical camera lens and glass prism symbolizing EXIF metadata inspection"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/20 to-transparent p-5 flex flex-col justify-end">
              <span className="text-xs text-amber-300">EXIF Provenance &amp; Integrity</span>
              <span className="text-sm font-medium text-white">
                Flags missing tags, future timestamps, and editing software signatures
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Architecture & Team Modules */}
      <section id="architecture" className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 glass-card rounded-[22px] p-6 sm:p-8 flex flex-col gap-5">
          <div className="flex items-center gap-2.5 text-slate-900 dark:text-white">
            <ShieldCheck className="w-5 h-5 text-sky-500" />
            <h2 className="font-display text-xl font-semibold">Technology Stack &amp; Safeguards</h2>
          </div>
          <div className="divide-y glass-hairline">
            {STACK_GROUPS.map((group) => (
              <div key={group.label} className="py-3.5">
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{group.label}</p>
                <p className="mt-1 text-sm text-slate-800 dark:text-slate-200">{group.items}</p>
              </div>
            ))}
          </div>
        </div>

        <div id="team" className="lg:col-span-5 glass-card-warm rounded-[22px] p-6 sm:p-8 flex flex-col gap-5">
          <div className="flex items-center gap-2.5 text-slate-900 dark:text-white">
            <FileSearch className="w-5 h-5 text-amber-500" />
            <h2 className="font-display text-xl font-semibold">Five-Module Organization</h2>
          </div>
          <div className="divide-y glass-hairline">
            {TEAM_MODULES.map((m) => (
              <div key={m.member} className="py-3 flex items-baseline justify-between gap-4">
                <span className="text-xs font-mono font-medium text-slate-500 dark:text-slate-400 shrink-0">
                  {m.member}
                </span>
                <span className="text-sm text-right text-slate-800 dark:text-slate-200">{m.area}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Quiet Footer */}
      <footer className="pt-6 pb-4 border-t glass-hairline flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500 dark:text-slate-400">
        <span>VeritasAI · Verify What You See. Trust What You Share.</span>
        <div className="flex items-center gap-5">
          <button
            type="button"
            onClick={toggleTheme}
            className="inline-flex items-center gap-1.5 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
          >
            {theme === 'dark' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
            <span>{theme === 'dark' ? 'Light theme' : 'Dark theme'}</span>
          </button>
          <button
            type="button"
            onClick={() => navigate(user ? 'verify' : 'auth')}
            className="hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
          >
            {user ? 'Open workspace' : 'Sign in'}
          </button>
        </div>
      </footer>
    </div>
  );
}
