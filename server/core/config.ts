import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

export const APP_ROOT = process.cwd();
export const IS_VERCEL = Boolean(process.env.VERCEL);
export const DATA_DIR = IS_VERCEL
  ? path.resolve('/tmp', 'veritasai-data')
  : path.resolve(APP_ROOT, 'data');
export const UPLOAD_DIR = path.resolve(DATA_DIR, 'uploads');
export const DB_PATH = process.env.VERITASAI_DB_PATH
  ? path.resolve(process.env.VERITASAI_DB_PATH)
  : path.resolve(DATA_DIR, 'veritasai.sqlite');

export const PORT = Number(process.env.PORT || 3000);
export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024; // 10 MB

export const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
]);

export const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 7; // 7 days

// Session signing key from env with ephemeral in-memory CSPRNG fallback.
export const SESSION_SECRET =
  process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 16
    ? process.env.SESSION_SECRET
    : crypto.randomBytes(32).toString('hex');

export function ensureRuntimeDirectories(): void {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

export function getProviderStatus() {
  return {
    geminiConfigured: Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY'),
    googleCustomSearchConfigured: Boolean(
      process.env.GOOGLE_CUSTOM_SEARCH_API_KEY && process.env.GOOGLE_CUSTOM_SEARCH_CX
    ),
    googleCloudVisionConfigured: Boolean(process.env.GOOGLE_CLOUD_VISION_API_KEY),
    openaiVisionConfigured: Boolean(process.env.OPENAI_API_KEY),
    reverseImageSearchConfigured: Boolean(process.env.REVERSE_IMAGE_SEARCH_API_KEY),
  };
}
