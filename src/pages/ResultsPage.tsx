import { motion } from 'framer-motion';
import {
  AlertTriangle,
  ArrowLeft,
  Camera,
  CheckCircle2,
  Download,
  ExternalLink,
  Eye,
  FileText,
  Globe,
  HelpCircle,
  MapPin,
  ScanSearch,
  XCircle,
} from 'lucide-react';
import { AuthImage } from '../components/AuthImage';
import { RadialGauge } from '../components/RadialGauge';
import { VerificationChat } from '../components/VerificationChat';
import { useApp } from '../context/AppContext';
import {
  formatBytes,
  formatDateShort,
  formatVerdictLabel,
  getSeverityColorClass,
  getVerdictColorClass,
  safeExternalHref,
} from '../lib/api';
import type { EvidenceItem } from '../types';

function EvidenceGroup({ title, items, emptyText }: { title: string; items: EvidenceItem[]; emptyText: string }) {
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-baseline justify-between">
        <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white">{title}</h3>
        <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
          {items.length}
        </span>
      </div>
      {items.length === 0 ? (
        <p className="text-xs text-slate-500 dark:text-slate-400 py-2">{emptyText}</p>
      ) : (
        <div className="divide-y glass-hairline">
          {items.map((ev) => {
            const href = safeExternalHref(ev.url);
            return (
              <div key={ev.id} className="py-3 flex flex-col gap-1.5">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    {href ? (
                      <a
                        href={href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-sm font-medium text-sky-600 dark:text-sky-400 hover:underline"
                      >
                        <span className="break-words">{ev.title}</span>
                        <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                      </a>
                    ) : (
                      <span className="text-sm font-medium text-slate-900 dark:text-white">{ev.title}</span>
                    )}
                    <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                      {ev.publisher}
                      {ev.publishedDate ? ` · ${ev.publishedDate}` : ''}
                      {` · Credibility ${ev.credibilityScore}/100 (${ev.credibilityTier})`}
                    </p>
                  </div>
                </div>
                <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">{ev.snippet}</p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">{ev.credibilityRationale}</p>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function ResultsPage() {
  const { activeReport, navigate } = useApp();

  if (!activeReport) {
    return (
      <div className="glass-card rounded-[22px] p-10 flex flex-col items-center justify-center text-center gap-4 min-h-[360px]">
        <ScanSearch className="w-10 h-10 text-slate-400" />
        <div>
          <h1 className="font-display text-xl font-semibold text-slate-900 dark:text-white">
            No report selected
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400 max-w-md">
            Upload an image to generate a new explainable verification report, or select one from your history.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate('verify')}
            className="px-4 py-2 rounded-xl text-xs font-semibold text-white bg-gradient-to-r from-blue-600 to-cyan-500 cursor-pointer"
          >
            Verify Image
          </button>
          <button
            type="button"
            onClick={() => navigate('history')}
            className="px-4 py-2 rounded-xl text-xs font-medium glass-card text-slate-800 dark:text-slate-200 cursor-pointer"
          >
            Open History
          </button>
        </div>
      </div>
    );
  }

  const r = activeReport;
  const gaugeVariant =
    r.verdict === 'TRUE' ? 'status' : r.verdict === 'MISLEADING' || r.verdict === 'FALSE' ? 'warm' : 'cool';

  const VerdictIcon =
    r.verdict === 'TRUE'
      ? CheckCircle2
      : r.verdict === 'MISLEADING'
        ? AlertTriangle
        : r.verdict === 'FALSE'
          ? XCircle
          : HelpCircle;

  const handleDownloadJson = () => {
    const blob = new Blob([JSON.stringify(r, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${r.verificationId}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
      className="flex flex-col gap-5"
    >
      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => navigate('history')}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          Verification History
        </button>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={handleDownloadJson}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium glass-card text-slate-700 dark:text-slate-200 hover:bg-white/90 dark:hover:bg-white/[0.08] cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            Export JSON Report
          </button>
          <button
            type="button"
            onClick={() => navigate('verify')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-white bg-gradient-to-r from-blue-600 to-cyan-500 cursor-pointer whitespace-nowrap"
          >
            <ScanSearch className="w-3.5 h-3.5" />
            Verify Another
          </button>
        </div>
      </div>

      {/* Verdict Summary Hero */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <div className="lg:col-span-5 glass-card rounded-[22px] p-4 flex flex-col gap-3">
          <div className="rounded-[14px] overflow-hidden bg-slate-950/60 aspect-[4/3]">
            <AuthImage
              src={r.image.previewUrl}
              alt={r.image.originalFilename}
              className="w-full h-full object-contain"
            />
          </div>
          <div className="px-1 flex flex-col gap-1 text-xs text-slate-500 dark:text-slate-400">
            <span className="font-medium text-slate-900 dark:text-slate-100 truncate">
              {r.image.originalFilename}
            </span>
            <span className="font-mono tabular-nums">
              {r.verificationId} · {formatDateShort(r.timestamp)} · {formatBytes(r.image.sizeBytes)}
            </span>
          </div>
        </div>

        <div className="lg:col-span-7 glass-card-warm rounded-[22px] p-6 sm:p-7 flex flex-col justify-between gap-5">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-5">
            <div className="flex flex-col gap-2 min-w-0">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Final Verdict · Severity:{' '}
                <strong className={getSeverityColorClass(r.severity)}>{r.severity}</strong>
              </p>
              <div className={`flex items-center gap-2.5 ${getVerdictColorClass(r.verdict)}`}>
                <VerdictIcon className="w-7 h-7 shrink-0" />
                <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight">
                  {formatVerdictLabel(r.verdict)}
                </h1>
              </div>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Caption reviewed:{' '}
                <span className="text-slate-800 dark:text-slate-200 italic">
                  {r.caption ? `"${r.caption}"` : 'No caption submitted'}
                </span>
              </p>
            </div>

            <RadialGauge
              value={r.confidence.overallScore}
              size={118}
              strokeWidth={9}
              variant={gaugeVariant}
              centerLabel={`${r.confidence.overallScore}%`}
              subLabel={r.confidence.label}
            />
          </div>

          <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-200">
            {r.explanation}
          </p>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-4 border-t glass-hairline text-xs">
            <div>
              <span className="text-slate-500 dark:text-slate-400">Evidence Quality</span>
              <p className="mt-0.5 font-mono text-sm font-semibold text-slate-900 dark:text-white tabular-nums">
                {r.confidence.evidenceQualityScore}/100
              </p>
            </div>
            <div>
              <span className="text-slate-500 dark:text-slate-400">Consistency</span>
              <p className="mt-0.5 font-mono text-sm font-semibold text-slate-900 dark:text-white tabular-nums">
                {r.confidence.consistencyScore}/100
              </p>
            </div>
            <div>
              <span className="text-slate-500 dark:text-slate-400">Metadata</span>
              <p className="mt-0.5 font-mono text-sm font-semibold text-slate-900 dark:text-white tabular-nums">
                {r.confidence.metadataIntegrityScore}/100
              </p>
            </div>
            <div>
              <span className="text-slate-500 dark:text-slate-400">Penalties</span>
              <p className="mt-0.5 font-mono text-sm font-semibold text-slate-900 dark:text-white tabular-nums">
                -{r.confidence.penaltyForConflicts + r.confidence.penaltyForMissingInfo}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Cross-Modal Analysis & Discrepancies */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 glass-card-cool rounded-[22px] p-6 flex flex-col gap-5">
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            Temporal, Geographical &amp; Contextual Analysis
          </h2>

          <div className="divide-y glass-hairline text-sm">
            <div className="pb-4">
              <p className="text-xs font-medium text-sky-600 dark:text-sky-400 mb-1">Temporal Analysis</p>
              <p className="text-slate-700 dark:text-slate-300 leading-relaxed">{r.temporalAnalysis}</p>
            </div>
            <div className="py-4">
              <p className="text-xs font-medium text-sky-600 dark:text-sky-400 mb-1">Geographical Analysis</p>
              <p className="text-slate-700 dark:text-slate-300 leading-relaxed">{r.geographicalAnalysis}</p>
            </div>
            <div className="pt-4">
              <p className="text-xs font-medium text-sky-600 dark:text-sky-400 mb-1">Contextual Analysis</p>
              <p className="text-slate-700 dark:text-slate-300 leading-relaxed">{r.contextualAnalysis}</p>
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 glass-card rounded-[22px] p-6 flex flex-col gap-4">
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            Detected Discrepancies
          </h2>
          {r.discrepancies.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400 py-2">
              No material discrepancies were flagged across metadata, visual cues, and retrieved evidence.
            </p>
          ) : (
            <div className="divide-y glass-hairline">
              {r.discrepancies.map((d, i) => (
                <div key={i} className="py-3 flex flex-col gap-1">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-mono text-slate-500 dark:text-slate-400">{d.category}</span>
                    <span className={`font-semibold ${getSeverityColorClass(d.severity)}`}>
                      {d.severity}
                    </span>
                  </div>
                  <p className="text-sm font-medium text-slate-900 dark:text-white">{d.title}</p>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{d.detail}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Retrieved Web Evidence */}
      <section className="glass-card rounded-[22px] p-6 flex flex-col gap-6">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-slate-900 dark:text-white">
            <Globe className="w-5 h-5 text-sky-500" />
            <h2 className="font-display text-base font-semibold">Retrieved Web Evidence</h2>
          </div>
          <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {r.evidenceUrls.length} unique sources
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <EvidenceGroup
            title="Supporting Evidence"
            items={r.supportingEvidence}
            emptyText="No retrieved external sources directly corroborated the central claim."
          />
          <EvidenceGroup
            title="Contradicting Evidence"
            items={r.contradictingEvidence}
            emptyText="No retrieved external sources directly refuted the central claim."
          />
        </div>

        {r.contextualEvidence.length > 0 && (
          <div className="pt-4 border-t glass-hairline">
            <EvidenceGroup
              title="Contextual References"
              items={r.contextualEvidence}
              emptyText=""
            />
          </div>
        )}
      </section>

      {/* Technical Findings: EXIF + Computer Vision/OCR + NLP */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-stretch">
        {/* EXIF Findings */}
        <div className="glass-card rounded-[22px] p-6 flex flex-col gap-4">
          <div className="flex items-center gap-2 text-slate-900 dark:text-white">
            <Camera className="w-4 h-4 text-sky-500" />
            <h2 className="font-display text-base font-semibold">EXIF Metadata</h2>
          </div>
          <div className="divide-y glass-hairline text-xs">
            <div className="py-2 flex justify-between gap-3">
              <span className="text-slate-500 dark:text-slate-400">Capture Date</span>
              <span className="font-mono text-slate-900 dark:text-slate-100 tabular-nums text-right">
                {r.exifFindings.captureDate || 'Absent'}
              </span>
            </div>
            <div className="py-2 flex justify-between gap-3">
              <span className="text-slate-500 dark:text-slate-400">Camera</span>
              <span className="text-slate-900 dark:text-slate-100 text-right">
                {[r.exifFindings.cameraMake, r.exifFindings.cameraModel].filter(Boolean).join(' ') || 'Absent'}
              </span>
            </div>
            <div className="py-2 flex justify-between gap-3">
              <span className="text-slate-500 dark:text-slate-400">Software</span>
              <span className="text-slate-900 dark:text-slate-100 text-right">
                {r.exifFindings.software || 'None recorded'}
              </span>
            </div>
            <div className="py-2 flex justify-between gap-3">
              <span className="text-slate-500 dark:text-slate-400">Dimensions</span>
              <span className="font-mono text-slate-900 dark:text-slate-100 tabular-nums text-right">
                {r.exifFindings.imageWidth && r.exifFindings.imageHeight
                  ? `${r.exifFindings.imageWidth} × ${r.exifFindings.imageHeight}`
                  : 'Unknown'}
              </span>
            </div>
            <div className="py-2 flex justify-between gap-3">
              <span className="text-slate-500 dark:text-slate-400 inline-flex items-center gap-1">
                <MapPin className="w-3 h-3" /> GPS
              </span>
              <span className="font-mono text-slate-900 dark:text-slate-100 tabular-nums text-right">
                {r.exifFindings.gps
                  ? `${r.exifFindings.gps.latitude}, ${r.exifFindings.gps.longitude}`
                  : 'Absent'}
              </span>
            </div>
            {r.exifFindings.gps?.reverseGeocodedLocation && (
              <div className="py-2 text-slate-600 dark:text-slate-300">
                {r.exifFindings.gps.reverseGeocodedLocation}
              </div>
            )}
            <div className="py-2 flex justify-between gap-3">
              <span className="text-slate-500 dark:text-slate-400">SHA-256</span>
              <span className="font-mono text-[10px] text-slate-700 dark:text-slate-300 truncate max-w-[160px]">
                {r.image.sha256}
              </span>
            </div>
          </div>
          {r.exifFindings.warnings.length > 0 && (
            <ul className="text-[11px] text-amber-600 dark:text-amber-400 flex flex-col gap-1 pt-2 border-t glass-hairline">
              {r.exifFindings.warnings.map((w, idx) => (
                <li key={idx}>• {w}</li>
              ))}
            </ul>
          )}
        </div>

        {/* Computer Vision & OCR */}
        <div className="glass-card rounded-[22px] p-6 flex flex-col gap-4">
          <div className="flex items-center gap-2 text-slate-900 dark:text-white">
            <Eye className="w-4 h-4 text-sky-500" />
            <h2 className="font-display text-base font-semibold">Computer Vision &amp; OCR</h2>
          </div>
          <p className="text-xs leading-relaxed text-slate-700 dark:text-slate-300">
            {r.visionFindings.summary}
          </p>
          <div className="divide-y glass-hairline text-xs">
            <div className="py-2">
              <span className="text-slate-500 dark:text-slate-400">Scene Type: </span>
              <span className="text-slate-900 dark:text-slate-100">{r.visionFindings.sceneType}</span>
            </div>
            <div className="py-2">
              <span className="text-slate-500 dark:text-slate-400">Objects: </span>
              <span className="text-slate-900 dark:text-slate-100">
                {r.visionFindings.objects.join(', ') || 'None noted'}
              </span>
            </div>
            <div className="py-2">
              <span className="text-slate-500 dark:text-slate-400">Landmarks: </span>
              <span className="text-slate-900 dark:text-slate-100">
                {r.visionFindings.landmarks.join(', ') || 'None identified'}
              </span>
            </div>
            <div className="py-2">
              <span className="text-slate-500 dark:text-slate-400">Embedded OCR Text: </span>
              <span className="font-mono text-slate-900 dark:text-slate-100 whitespace-pre-wrap break-words">
                {r.ocrResults || 'No readable text detected'}
              </span>
            </div>
            <div className="py-2">
              <span className="text-slate-500 dark:text-slate-400">Synthetic Media Risk: </span>
              <span className="font-semibold text-slate-900 dark:text-slate-100">
                {r.visionFindings.aiGenerationRisk}
              </span>
              <p className="mt-1 text-slate-600 dark:text-slate-300">{r.visionFindings.aiGenerationRationale}</p>
            </div>
          </div>
        </div>

        {/* NLP Claims & Entities */}
        <div className="glass-card rounded-[22px] p-6 flex flex-col gap-4">
          <div className="flex items-center gap-2 text-slate-900 dark:text-white">
            <FileText className="w-4 h-4 text-sky-500" />
            <h2 className="font-display text-base font-semibold">NLP Claims &amp; Entities</h2>
          </div>

          {r.extractedClaims.length > 0 ? (
            <div className="divide-y glass-hairline text-xs">
              {r.extractedClaims.map((c, idx) => (
                <div key={idx} className="py-2">
                  <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                    {c.category} · {c.verifiable ? 'Verifiable' : 'Subjective'}
                  </span>
                  <p className="mt-0.5 text-slate-900 dark:text-slate-100">{c.claim}</p>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-slate-500 dark:text-slate-400">No explicit factual claims extracted.</p>
          )}

          <div className="pt-2 border-t glass-hairline text-xs flex flex-col gap-1.5 text-slate-600 dark:text-slate-300">
            <div>
              <strong className="text-slate-800 dark:text-slate-200">Locations:</strong>{' '}
              {r.nlpFindings.locations.join(', ') || 'None'}
            </div>
            <div>
              <strong className="text-slate-800 dark:text-slate-200">Dates:</strong>{' '}
              {r.nlpFindings.dates.join(', ') || 'None'}
            </div>
            <div>
              <strong className="text-slate-800 dark:text-slate-200">People:</strong>{' '}
              {r.nlpFindings.people.join(', ') || 'None'}
            </div>
            <div>
              <strong className="text-slate-800 dark:text-slate-200">Organizations:</strong>{' '}
              {r.nlpFindings.organizations.join(', ') || 'None'}
            </div>
            {r.nlpFindings.relativeDateNote && (
              <div className="pt-1 text-[11px] text-amber-600 dark:text-amber-400">
                {r.nlpFindings.relativeDateNote}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* AI Verification Chatbox scoped to this report */}
      <VerificationChat report={r} compact />

      {/* Methodology & Limitations */}
      <section className="glass-card rounded-[22px] p-6 flex flex-col gap-3 text-xs text-slate-600 dark:text-slate-300">
        <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
          Scoring Methodology &amp; Known Limitations
        </h2>
        <p>{r.confidence.methodologyNote}</p>
        <ul className="flex flex-col gap-1">
          {r.limitations.map((lim, i) => (
            <li key={i}>• {lim}</li>
          ))}
        </ul>
      </section>
    </motion.div>
  );
}
