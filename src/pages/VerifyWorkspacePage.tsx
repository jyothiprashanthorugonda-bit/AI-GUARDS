import React, { useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  AlertCircle,
  CheckCircle2,
  ImagePlus,
  Loader2,
  RotateCcw,
  ScanSearch,
  ShieldCheck,
  Upload,
} from 'lucide-react';
import { AuthImage } from '../components/AuthImage';
import { useApp } from '../context/AppContext';
import { api, formatBytes } from '../lib/api';
import type { UploadResponse } from '../types';

const ALLOWED_EXTS = new Set(['image/jpeg', 'image/jpg', 'image/png', 'image/webp']);
const ANALYSIS_STAGES = [
  'Reading EXIF metadata and binary header signature',
  'Running computer vision, landmark check, and OCR',
  'Extracting factual claims and retrieving live web evidence',
  'Synthesizing discrepancies and explainable verdict',
];

export function VerifyWorkspacePage() {
  const { setActiveReport, navigate } = useApp();
  const inputRef = useRef<HTMLInputElement | null>(null);

  const [dragActive, setDragActive] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploaded, setUploaded] = useState<UploadResponse | null>(null);
  const [caption, setCaption] = useState('');
  const [sourceUrl, setSourceUrl] = useState('');
  const [analyzing, setAnalyzing] = useState(false);
  const [stageIndex, setStageIndex] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const handleFile = async (file: File) => {
    setError(null);
    setSuccessMessage(null);

    if (!ALLOWED_EXTS.has(file.type.toLowerCase())) {
      setError('Unsupported file format. Please select a JPG, JPEG, PNG, or WebP image.');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setError('Image exceeds the 10 MB maximum upload limit.');
      return;
    }

    setUploading(true);
    setUploadProgress(25);
    const progTimer = setInterval(() => {
      setUploadProgress((prev) => (prev < 85 ? prev + 15 : prev));
    }, 180);

    try {
      const res = await api.uploadImage(file);
      setUploadProgress(100);
      setUploaded(res);
      setSuccessMessage('Image validated and EXIF metadata extracted. Add a caption and click Analyze Image.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to upload image.');
      setUploaded(null);
    } finally {
      clearInterval(progTimer);
      setUploading(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragActive(false);
    const file = e.dataTransfer.files?.[0];
    if (file) void handleFile(file);
  };

  const handleAnalyze = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!uploaded) {
      setError('Please upload an image before starting verification.');
      return;
    }

    setError(null);
    setSuccessMessage(null);
    setAnalyzing(true);
    setStageIndex(0);

    const timer = setInterval(() => {
      setStageIndex((prev) => (prev < ANALYSIS_STAGES.length - 1 ? prev + 1 : prev));
    }, 2600);

    try {
      const res = await api.analyzeImage({
        imageId: uploaded.imageId,
        caption: caption.trim(),
        sourceUrl: sourceUrl.trim() || undefined,
      });
      setActiveReport(res.report);
      navigate('results');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Verification analysis failed.');
    } finally {
      clearInterval(timer);
      setAnalyzing(false);
    }
  };

  const handleReset = () => {
    setUploaded(null);
    setCaption('');
    setSourceUrl('');
    setError(null);
    setSuccessMessage(null);
    setUploadProgress(0);
    setStageIndex(0);
    if (inputRef.current) inputRef.current.value = '';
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
            Image Verification Workspace
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
            Upload a photograph and its associated caption to run EXIF, vision, OCR, NLP, and web-grounded verification.
          </p>
        </div>
        {(uploaded || caption || sourceUrl) && (
          <button
            type="button"
            onClick={handleReset}
            disabled={analyzing || uploading}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium glass-card text-slate-700 dark:text-slate-200 hover:bg-white/90 dark:hover:bg-white/[0.08] disabled:opacity-50 cursor-pointer whitespace-nowrap self-start sm:self-auto"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset Workspace
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Upload & Preview Column */}
        <section className="lg:col-span-6 glass-card-cool rounded-[22px] p-6 flex flex-col gap-4">
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            1. Upload Image
          </h2>

          {!uploaded ? (
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragActive(true);
              }}
              onDragLeave={() => setDragActive(false)}
              onDrop={handleDrop}
              onClick={() => inputRef.current?.click()}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') inputRef.current?.click();
              }}
              className={`flex-1 min-h-[290px] rounded-[18px] border-2 border-dashed flex flex-col items-center justify-center text-center p-8 gap-4 transition-colors cursor-pointer ${
                dragActive
                  ? 'border-sky-400 bg-sky-500/10'
                  : 'border-slate-300/80 dark:border-slate-700/80 hover:border-sky-400/70 hover:bg-slate-900/[0.02] dark:hover:bg-white/[0.02]'
              }`}
            >
              <div className="w-14 h-14 rounded-2xl bg-sky-500/15 flex items-center justify-center text-sky-500">
                {uploading ? <Loader2 className="w-7 h-7 animate-spin" /> : <ImagePlus className="w-7 h-7" />}
              </div>
              <div>
                <p className="font-display text-base font-semibold text-slate-900 dark:text-white">
                  {uploading ? 'Validating image & reading EXIF...' : 'Drop your image here'}
                </p>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  JPG, JPEG, PNG, or WebP · Maximum 10 MB
                </p>
              </div>
              {uploading ? (
                <div className="w-full max-w-xs h-1.5 rounded-full bg-slate-300/60 dark:bg-slate-800 overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-sky-400 to-blue-600 transition-all duration-200"
                    style={{ width: `${uploadProgress}%` }}
                  />
                </div>
              ) : (
                <span className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold text-slate-800 dark:text-slate-100 bg-slate-900/5 dark:bg-white/[0.08]">
                  <Upload className="w-3.5 h-3.5" />
                  Browse Files
                </span>
              )}
              <input
                ref={inputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) void handleFile(file);
                }}
                className="hidden"
              />
            </div>
          ) : (
            <div className="flex flex-col gap-4">
              <div className="relative rounded-[16px] overflow-hidden bg-slate-950/60 aspect-[4/3]">
                <AuthImage
                  src={uploaded.previewUrl}
                  alt={uploaded.originalFilename}
                  className="w-full h-full object-contain"
                />
              </div>

              <div className="divide-y glass-hairline text-xs">
                <div className="py-2 flex items-center justify-between gap-4">
                  <span className="text-slate-500 dark:text-slate-400">Filename</span>
                  <span className="font-medium text-slate-900 dark:text-slate-100 truncate max-w-[240px]">
                    {uploaded.originalFilename}
                  </span>
                </div>
                <div className="py-2 flex items-center justify-between gap-4">
                  <span className="text-slate-500 dark:text-slate-400">Format &amp; Size</span>
                  <span className="font-mono tabular-nums text-slate-900 dark:text-slate-100">
                    {uploaded.exifFindings.imageFormat} · {formatBytes(uploaded.sizeBytes)}
                  </span>
                </div>
                <div className="py-2 flex items-center justify-between gap-4">
                  <span className="text-slate-500 dark:text-slate-400">Dimensions</span>
                  <span className="font-mono tabular-nums text-slate-900 dark:text-slate-100">
                    {uploaded.width && uploaded.height ? `${uploaded.width} × ${uploaded.height} px` : 'Unknown'}
                  </span>
                </div>
                <div className="py-2 flex items-center justify-between gap-4">
                  <span className="text-slate-500 dark:text-slate-400">EXIF Metadata</span>
                  <span className="font-medium text-slate-900 dark:text-slate-100">
                    {uploaded.exifFindings.present
                      ? [uploaded.exifFindings.cameraMake, uploaded.exifFindings.captureDate]
                          .filter(Boolean)
                          .join(' · ') || 'Present'
                      : 'Not embedded'}
                  </span>
                </div>
              </div>
            </div>
          )}
        </section>

        {/* Caption & Analyze Column */}
        <section className="lg:col-span-6 glass-card-warm rounded-[22px] p-6 flex flex-col justify-between gap-5">
          <form onSubmit={handleAnalyze} className="flex flex-col gap-4 h-full">
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              2. Claim &amp; Context
            </h2>

            <div className="flex flex-col gap-1.5 flex-1">
              <label htmlFor="caption-input" className="text-xs font-medium text-slate-700 dark:text-slate-300">
                Submitted caption or claim
              </label>
              <textarea
                id="caption-input"
                rows={6}
                maxLength={2000}
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
                placeholder='Example: "Heavy flooding submerged the central market on December 20, 2026."'
                className="w-full flex-1 rounded-xl p-3.5 text-sm bg-white/80 dark:bg-slate-950/60 border glass-hairline text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500 resize-none"
              />
              <p className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums text-right">
                {caption.length} / 2000 characters
              </p>
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="source-url-input" className="text-xs font-medium text-slate-700 dark:text-slate-300">
                Original source URL (optional)
              </label>
              <input
                id="source-url-input"
                type="url"
                value={sourceUrl}
                onChange={(e) => setSourceUrl(e.target.value)}
                placeholder="https://example.com/article"
                className="w-full rounded-xl px-3.5 py-2.5 text-sm bg-white/80 dark:bg-slate-950/60 border glass-hairline text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
            </div>

            {error && (
              <div role="alert" className="flex items-start gap-2.5 text-xs text-rose-600 dark:text-rose-400 py-1">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            {successMessage && !error && !analyzing && (
              <div className="flex items-start gap-2.5 text-xs text-emerald-600 dark:text-emerald-400 py-1">
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{successMessage}</span>
              </div>
            )}

            {analyzing && (
              <div className="rounded-xl p-3.5 bg-slate-900/[0.04] dark:bg-white/[0.05] flex flex-col gap-2">
                <div className="flex items-center gap-2 text-xs font-medium text-sky-600 dark:text-sky-400">
                  <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                  <span>{ANALYSIS_STAGES[stageIndex]}</span>
                </div>
                <div className="h-1 rounded-full bg-slate-300/60 dark:bg-slate-800 overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-sky-400 via-blue-500 to-amber-400 transition-all duration-700"
                    style={{ width: `${Math.round(((stageIndex + 1) / ANALYSIS_STAGES.length) * 95)}%` }}
                  />
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={!uploaded || analyzing || uploading}
              className="mt-1 inline-flex items-center justify-center gap-2 w-full py-3 px-4 rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-blue-600 to-cyan-500 hover:from-blue-500 hover:to-cyan-400 disabled:opacity-50 transition-all shadow-[0_10px_26px_-8px_rgba(37,99,235,0.75)] cursor-pointer"
            >
              {analyzing ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Running Multimodal Verification...
                </>
              ) : (
                <>
                  <ScanSearch className="w-4 h-4" />
                  Analyze Image
                </>
              )}
            </button>

            <p className="flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
              <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
              Uploaded images and captions are treated as untrusted data and stored privately in your account.
            </p>
          </form>
        </section>
      </div>
    </motion.div>
  );
}
