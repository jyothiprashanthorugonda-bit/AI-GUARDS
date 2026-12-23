import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express, { type NextFunction, type Request, type Response } from 'express';
import multer from 'multer';
import {
  ALLOWED_MIME_TYPES,
  MAX_UPLOAD_BYTES,
  UPLOAD_DIR,
  ensureRuntimeDirectories,
  getProviderStatus,
} from '../core/config.ts';
import {
  createRateLimiter,
  extractBearerToken,
  hashPassword,
  hashToken,
  isSafeHttpUrl,
  resolveSafeUploadPath,
  sanitizeDisplayFilename,
  signAuthToken,
  validateMagicBytes,
  verifyAuthToken,
  verifyPassword,
} from '../core/security.ts';
import { checkDatabaseHealth, getDb, pruneExpiredRevokedTokens } from '../database/db.ts';
import { extractExifMetadata } from '../metadata/exif.ts';
import { buildVerificationReport } from '../reporting/reportBuilder.ts';
import type { AuthUser, DashboardStats, ExifFindings, SeverityType, VerdictType, VerificationReport } from '../types.ts';
import {
  analyzeAndVerifyImage,
  chatVerifyQuestion,
  type ChatHistoryMessage,
} from '../vision/gemini.ts';

interface AuthenticatedRequest extends Request {
  user?: AuthUser;
  authToken?: string;
}

const router = express.Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_UPLOAD_BYTES,
    files: 1,
  },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_MIME_TYPES.has(file.mimetype.toLowerCase())) {
      return cb(new Error('Unsupported format. Please upload JPG, JPEG, PNG, or WebP images.'));
    }
    cb(null, true);
  },
});

const authRateLimiter = createRateLimiter({
  windowMs: 60_000,
  maxRequests: 25,
  message: 'Too many authentication attempts. Please wait a minute and try again.',
});

const analyzeRateLimiter = createRateLimiter({
  windowMs: 60_000,
  maxRequests: 20,
  message: 'Analysis rate limit reached. Please wait a moment before submitting another image.',
});

function mapUserRow(row: Record<string, unknown>): AuthUser {
  return {
    id: String(row.id),
    email: String(row.email),
    displayName: String(row.display_name),
    role: String(row.role || 'analyst'),
    themePreference: row.theme_preference === 'light' ? 'light' : 'dark',
    createdAt: String(row.created_at),
  };
}

function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  const token = extractBearerToken(req);
  if (!token) {
    return res.status(401).json({ error: 'Authentication required. Please sign in.' });
  }
  const payload = verifyAuthToken(token);
  if (!payload) {
    return res.status(401).json({ error: 'Session expired or invalid. Please sign in again.' });
  }

  const db = getDb();
  const tokenHash = hashToken(token);
  const revoked = db.prepare('SELECT 1 FROM revoked_tokens WHERE token_hash = ?').get(tokenHash);
  if (revoked) {
    return res.status(401).json({ error: 'Session has been signed out. Please sign in again.' });
  }

  const row = db
    .prepare('SELECT id, email, display_name, role, theme_preference, created_at FROM users WHERE id = ?')
    .get(payload.sub) as Record<string, unknown> | undefined;

  if (!row) {
    return res.status(401).json({ error: 'Account not found.' });
  }

  req.user = mapUserRow(row);
  req.authToken = token;
  next();
}

// -----------------------------------------------------------------------------
// Health Check
// -----------------------------------------------------------------------------
router.get('/health', (_req, res) => {
  const dbHealthy = checkDatabaseHealth();
  const providers = getProviderStatus();
  const status = dbHealthy ? 'ok' : 'degraded';
  res.status(dbHealthy ? 200 : 503).json({
    status,
    timestamp: new Date().toISOString(),
    database: dbHealthy ? 'connected' : 'unavailable',
    engines: {
      exifMetadata: 'active',
      multimodalVision: providers.geminiConfigured ? 'active' : 'unconfigured',
      nlpClaimExtraction: providers.geminiConfigured ? 'active' : 'unconfigured',
      webSearchGrounding: providers.geminiConfigured ? 'active' : 'unconfigured',
      googleCustomSearch: providers.googleCustomSearchConfigured ? 'configured' : 'optional',
      googleCloudVision: providers.googleCloudVisionConfigured ? 'configured' : 'optional',
      openaiVision: providers.openaiVisionConfigured ? 'configured' : 'optional',
      reverseImageSearch: providers.reverseImageSearchConfigured ? 'configured' : 'optional',
    },
  });
});

// -----------------------------------------------------------------------------
// Authentication
// -----------------------------------------------------------------------------
router.post('/auth/register', authRateLimiter, async (req, res) => {
  try {
    const email = String(req.body?.email || '').trim().toLowerCase();
    const displayName = String(req.body?.displayName || '').trim();
    const password = String(req.body?.password || '');

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ error: 'Please provide a valid email address.' });
    }
    if (displayName.length < 2 || displayName.length > 60) {
      return res.status(400).json({ error: 'Display name must be between 2 and 60 characters.' });
    }
    if (password.length < 8) {
      return res.status(400).json({ error: 'Password must be at least 8 characters long.' });
    }

    const db = getDb();
    const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
    if (existing) {
      return res.status(409).json({ error: 'An account with this email already exists.' });
    }

    const id = crypto.randomUUID();
    const now = new Date().toISOString();
    const passwordHash = await hashPassword(password);

    db.prepare(
      `INSERT INTO users (id, email, display_name, password_hash, role, theme_preference, created_at, updated_at)
       VALUES (?, ?, ?, ?, 'analyst', 'dark', ?, ?)`
    ).run(id, email, displayName, passwordHash, now, now);

    const user: AuthUser = {
      id,
      email,
      displayName,
      role: 'analyst',
      themePreference: 'dark',
      createdAt: now,
    };

    const { token, expiresAt } = signAuthToken(user);
    return res.status(201).json({ token, expiresAt, user });
  } catch (err) {
    console.error('Register error:', err);
    return res.status(500).json({ error: 'Unable to create account right now.' });
  }
});

router.post('/auth/login', authRateLimiter, async (req, res) => {
  try {
    const email = String(req.body?.email || '').trim().toLowerCase();
    const password = String(req.body?.password || '');

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required.' });
    }

    const db = getDb();
    const row = db
      .prepare(
        'SELECT id, email, display_name, password_hash, role, theme_preference, created_at FROM users WHERE email = ?'
      )
      .get(email) as Record<string, unknown> | undefined;

    if (!row || !(await verifyPassword(password, String(row.password_hash)))) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const user = mapUserRow(row);
    const { token, expiresAt } = signAuthToken(user);
    return res.json({ token, expiresAt, user });
  } catch (err) {
    console.error('Login error:', err);
    return res.status(500).json({ error: 'Unable to sign in right now.' });
  }
});

router.post('/auth/logout', requireAuth, (req: AuthenticatedRequest, res) => {
  try {
    if (req.authToken) {
      const payload = verifyAuthToken(req.authToken);
      const db = getDb();
      pruneExpiredRevokedTokens();
      db.prepare('INSERT OR IGNORE INTO revoked_tokens (token_hash, expires_at) VALUES (?, ?)').run(
        hashToken(req.authToken),
        payload?.exp ?? Date.now() + 86_400_000
      );
    }
    return res.json({ ok: true });
  } catch {
    return res.json({ ok: true });
  }
});

router.get('/auth/me', requireAuth, (req: AuthenticatedRequest, res) => {
  return res.json({ user: req.user });
});

router.put('/auth/profile', requireAuth, (req: AuthenticatedRequest, res) => {
  try {
    const userId = req.user!.id;
    const rawName = req.body?.displayName;
    const rawTheme = req.body?.themePreference;

    const displayName =
      typeof rawName === 'string' && rawName.trim().length >= 2 && rawName.trim().length <= 60
        ? rawName.trim()
        : req.user!.displayName;
    const themePreference = rawTheme === 'light' || rawTheme === 'dark' ? rawTheme : req.user!.themePreference;
    const now = new Date().toISOString();

    const db = getDb();
    db.prepare('UPDATE users SET display_name = ?, theme_preference = ?, updated_at = ? WHERE id = ?').run(
      displayName,
      themePreference,
      now,
      userId
    );

    const updated: AuthUser = {
      ...req.user!,
      displayName,
      themePreference,
    };
    return res.json({ user: updated });
  } catch (err) {
    console.error('Profile update error:', err);
    return res.status(500).json({ error: 'Unable to update profile settings.' });
  }
});

// -----------------------------------------------------------------------------
// Image Upload & Real EXIF Extraction
// -----------------------------------------------------------------------------
router.post('/verify/upload', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  upload.single('image')(req, res, async (uploadErr: unknown) => {
    if (uploadErr) {
      if (uploadErr instanceof multer.MulterError && uploadErr.code === 'LIMIT_FILE_SIZE') {
        return res.status(413).json({ error: 'Image exceeds the 10 MB maximum upload size.' });
      }
      const message = uploadErr instanceof Error ? uploadErr.message : 'Invalid file upload.';
      return res.status(400).json({ error: message });
    }

    if (!req.file) {
      return res.status(400).json({ error: 'No image file received.' });
    }

    try {
      const magic = validateMagicBytes(req.file.buffer);
      if (!magic.valid || !magic.detectedMime || !magic.ext) {
        return res.status(400).json({
          error: 'File contents do not match a valid JPG, PNG, or WebP image signature.',
        });
      }

      ensureRuntimeDirectories();
      const imageId = crypto.randomUUID();
      const storedFilename = `${imageId}${magic.ext}`;
      const targetPath = resolveSafeUploadPath(storedFilename);
      if (!targetPath) {
        return res.status(400).json({ error: 'Invalid upload storage path.' });
      }

      const exifFindings = await extractExifMetadata(req.file.buffer, magic.detectedMime);
      fs.writeFileSync(targetPath, req.file.buffer);

      const originalFilename = sanitizeDisplayFilename(req.file.originalname);
      const now = new Date().toISOString();

      const db = getDb();
      db.prepare(
        `INSERT INTO uploaded_images
          (id, user_id, original_filename, stored_filename, mime_type, size_bytes, sha256, width, height, exif_json, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).run(
        imageId,
        req.user!.id,
        originalFilename,
        storedFilename,
        magic.detectedMime,
        req.file.size,
        exifFindings.sha256,
        exifFindings.imageWidth,
        exifFindings.imageHeight,
        JSON.stringify(exifFindings),
        now
      );

      return res.status(201).json({
        imageId,
        originalFilename,
        mimeType: magic.detectedMime,
        sizeBytes: req.file.size,
        width: exifFindings.imageWidth,
        height: exifFindings.imageHeight,
        sha256: exifFindings.sha256,
        previewUrl: `/api/verify/file/${imageId}`,
        exifFindings,
      });
    } catch (err) {
      console.error('Upload error:', err);
      return res.status(500).json({ error: 'Failed to process uploaded image.' });
    }
  });
});

// -----------------------------------------------------------------------------
// Authenticated Image Preview Retrieval
// -----------------------------------------------------------------------------
router.get('/verify/file/:imageId', requireAuth, (req: AuthenticatedRequest, res) => {
  const imageId = String(req.params.imageId || '');
  const db = getDb();
  const row = db
    .prepare('SELECT stored_filename, mime_type FROM uploaded_images WHERE id = ? AND user_id = ?')
    .get(imageId, req.user!.id) as { stored_filename: string; mime_type: string } | undefined;

  if (!row) {
    return res.status(404).json({ error: 'Image not found.' });
  }

  const filePath = resolveSafeUploadPath(row.stored_filename);
  if (!filePath || !fs.existsSync(filePath)) {
    return res.status(404).json({ error: 'Image file unavailable on disk.' });
  }

  res.setHeader('Content-Type', row.mime_type);
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Cache-Control', 'private, max-age=3600');
  return res.sendFile(path.resolve(filePath));
});

// -----------------------------------------------------------------------------
// Full Multimodal Analysis Pipeline
// -----------------------------------------------------------------------------
router.post('/verify/analyze', requireAuth, analyzeRateLimiter, async (req: AuthenticatedRequest, res) => {
  const imageId = String(req.body?.imageId || '').trim();
  const caption = String(req.body?.caption || '').trim().slice(0, 2000);
  const rawSourceUrl = String(req.body?.sourceUrl || '').trim();

  if (!imageId) {
    return res.status(400).json({ error: 'An uploaded imageId is required to run analysis.' });
  }

  let sourceUrl: string | null = null;
  if (rawSourceUrl) {
    if (!isSafeHttpUrl(rawSourceUrl)) {
      return res.status(400).json({ error: 'Source URL must be a valid public http:// or https:// address.' });
    }
    sourceUrl = rawSourceUrl;
  }

  const db = getDb();
  const imageRow = db
    .prepare(
      `SELECT id, original_filename, stored_filename, mime_type, size_bytes, sha256, width, height, exif_json
       FROM uploaded_images WHERE id = ? AND user_id = ?`
    )
    .get(imageId, req.user!.id) as Record<string, unknown> | undefined;

  if (!imageRow) {
    return res.status(404).json({ error: 'Uploaded image not found for your account.' });
  }

  const filePath = resolveSafeUploadPath(String(imageRow.stored_filename));
  if (!filePath || !fs.existsSync(filePath)) {
    return res.status(404).json({ error: 'Uploaded image file is missing from storage.' });
  }

  const providers = getProviderStatus();
  if (!providers.geminiConfigured) {
    return res.status(503).json({
      error:
        'Multimodal AI verification requires GEMINI_API_KEY to be configured on the server. Local EXIF extraction succeeded, and no fabricated verdicts were generated.',
      code: 'GEMINI_KEY_MISSING',
    });
  }

  try {
    const fileBuffer = fs.readFileSync(filePath);
    const base64Image = fileBuffer.toString('base64');
    const mimeType = String(imageRow.mime_type);
    const exifFindings = JSON.parse(String(imageRow.exif_json)) as ExifFindings;

    // Unified single-pass multimodal Vision, OCR, NLP, optional web evidence, & TRUE/MISLEADING/FALSE verdict
    const analysis = await analyzeAndVerifyImage({
      base64Image,
      mimeType,
      caption,
      sourceUrl,
      exif: exifFindings,
    });

    const verificationId = `VAI-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
    const timestamp = new Date().toISOString();
    const providerMode: VerificationReport['providerMode'] = analysis.searchSucceeded
      ? 'LIVE_MULTIMODAL_GROUNDED'
      : 'LIVE_VISION_NO_SEARCH';

    const report = buildVerificationReport({
      verificationId,
      timestamp,
      providerMode,
      image: {
        id: String(imageRow.id),
        originalFilename: String(imageRow.original_filename),
        mimeType,
        sizeBytes: Number(imageRow.size_bytes),
        width: imageRow.width !== null ? Number(imageRow.width) : null,
        height: imageRow.height !== null ? Number(imageRow.height) : null,
        sha256: String(imageRow.sha256),
      },
      caption,
      sourceUrl,
      exifFindings,
      visionFindings: analysis.vision,
      nlpFindings: analysis.nlp,
      evidenceItems: analysis.evidenceItems,
      discrepancies: analysis.discrepancies,
      verdict: analysis.verdict,
      severity: analysis.severity,
      confidence: analysis.confidence,
      explanation: analysis.explanation,
      temporalAnalysis: analysis.temporalAnalysis,
      geographicalAnalysis: analysis.geographicalAnalysis,
      contextualAnalysis: analysis.contextualAnalysis,
      limitations: analysis.limitations,
    });

    db.prepare(
      `INSERT INTO reports
        (id, user_id, image_id, caption, source_url, verdict, confidence_score, severity, summary_explanation, report_json, provider_mode, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      verificationId,
      req.user!.id,
      imageId,
      caption || '(No caption provided)',
      sourceUrl,
      report.verdict,
      report.confidence.overallScore,
      report.severity,
      report.explanation,
      JSON.stringify(report),
      providerMode,
      timestamp
    );

    const insertEvidence = db.prepare(
      `INSERT INTO evidence_items
        (id, report_id, title, url, publisher, published_date, snippet, claim_association, classification, credibility_score, credibility_rationale, retrieved_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );
    for (const item of analysis.evidenceItems) {
      insertEvidence.run(
        item.id,
        verificationId,
        item.title,
        item.url,
        item.publisher,
        item.publishedDate,
        item.snippet,
        item.claimAssociation,
        item.classification,
        item.credibilityScore,
        item.credibilityRationale,
        item.retrievedAt
      );
    }

    return res.status(201).json({ report });
  } catch (err) {
    console.error('Analyze pipeline error:', err);
    const message = err instanceof Error ? err.message : 'Multimodal verification failed.';
    if (message.includes('API_KEY_INVALID') || message.includes('PERMISSION_DENIED')) {
      return res.status(502).json({
        error: 'The configured API key was rejected. Please check Settings > Secrets in AI Studio.',
      });
    }
    if (message.includes('RESOURCE_EXHAUSTED') || message.includes('429')) {
      return res.status(429).json({
        error: 'Verification provider quota reached. Please wait a moment and try again.',
      });
    }
    return res.status(502).json({ error: `Verification analysis failed: ${message}` });
  }
});

// -----------------------------------------------------------------------------
// AI Verification Chatbox Endpoint
// -----------------------------------------------------------------------------
router.post('/chat/verify', requireAuth, analyzeRateLimiter, async (req: AuthenticatedRequest, res) => {
  try {
    const message = String(req.body?.message || '').trim().slice(0, 1500);
    if (!message) {
      return res.status(400).json({ error: 'Please enter a question or claim to verify.' });
    }

    const providers = getProviderStatus();
    if (!providers.geminiConfigured) {
      return res.status(503).json({
        error: 'The AI verification assistant requires GEMINI_API_KEY to be configured on the server.',
      });
    }

    const rawHistory = Array.isArray(req.body?.history) ? req.body.history : [];
    const history: ChatHistoryMessage[] = rawHistory
      .filter(
        (m: unknown): m is { role: 'user' | 'assistant'; content: string } =>
          typeof m === 'object' &&
          m !== null &&
          ((m as Record<string, unknown>).role === 'user' || (m as Record<string, unknown>).role === 'assistant') &&
          typeof (m as Record<string, unknown>).content === 'string'
      )
      .slice(-8)
      .map((m: { role: 'user' | 'assistant'; content: string }) => ({ role: m.role, content: m.content.slice(0, 1000) }));

    let reportContext: VerificationReport | null = null;
    const reportId = String(req.body?.reportId || '').trim();
    if (reportId) {
      const db = getDb();
      const row = db
        .prepare('SELECT report_json FROM reports WHERE id = ? AND user_id = ?')
        .get(reportId, req.user!.id) as { report_json: string } | undefined;
      if (row) {
        reportContext = JSON.parse(row.report_json) as VerificationReport;
      }
    }

    const result = await chatVerifyQuestion({ message, history, reportContext });
    return res.json({
      ...result,
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    console.error('Chat verify error:', err);
    const msg = err instanceof Error ? err.message : 'Unable to answer right now.';
    if (msg.includes('RESOURCE_EXHAUSTED') || msg.includes('429')) {
      return res.status(429).json({
        error: 'Verification assistant rate limit reached. Please wait a moment and try again.',
      });
    }
    return res.status(502).json({ error: `Verification chat failed: ${msg}` });
  }
});

// -----------------------------------------------------------------------------
// Verification History & Single Report Endpoints
// -----------------------------------------------------------------------------
router.get('/verify/history', requireAuth, (req: AuthenticatedRequest, res) => {
  const query = String(req.query.q || '').trim().toLowerCase();
  const verdict = String(req.query.verdict || '').trim().toUpperCase();
  const validVerdicts = new Set(['TRUE', 'MISLEADING', 'FALSE', 'INSUFFICIENT_EVIDENCE']);

  const db = getDb();
  const rows = db
    .prepare(
      `SELECT r.id, r.caption, r.verdict, r.confidence_score, r.severity, r.summary_explanation, r.provider_mode, r.created_at,
              i.id AS image_id, i.original_filename
       FROM reports r
       JOIN uploaded_images i ON r.image_id = i.id
       WHERE r.user_id = ?
       ORDER BY r.created_at DESC`
    )
    .all(req.user!.id) as Array<Record<string, unknown>>;

  const filtered = rows
    .filter((row) => {
      if (validVerdicts.has(verdict) && String(row.verdict) !== verdict) return false;
      if (query) {
        const hay = `${row.id} ${row.caption} ${row.original_filename} ${row.summary_explanation}`.toLowerCase();
        return hay.includes(query);
      }
      return true;
    })
    .map((row) => ({
      verificationId: String(row.id),
      caption: String(row.caption),
      originalFilename: String(row.original_filename),
      verdict: String(row.verdict) as VerdictType,
      severity: String(row.severity) as SeverityType,
      confidenceScore: Number(row.confidence_score),
      summaryExplanation: String(row.summary_explanation),
      providerMode: String(row.provider_mode),
      createdAt: String(row.created_at),
      previewUrl: `/api/verify/file/${String(row.image_id)}`,
    }));

  return res.json({ reports: filtered, total: filtered.length });
});

router.get('/verify/:reportId', requireAuth, (req: AuthenticatedRequest, res) => {
  const reportId = String(req.params.reportId || '');
  const db = getDb();
  const row = db
    .prepare('SELECT report_json FROM reports WHERE id = ? AND user_id = ?')
    .get(reportId, req.user!.id) as { report_json: string } | undefined;

  if (!row) {
    return res.status(404).json({ error: 'Verification report not found.' });
  }

  return res.json({ report: JSON.parse(row.report_json) as VerificationReport });
});

router.delete('/verify/:reportId', requireAuth, (req: AuthenticatedRequest, res) => {
  const reportId = String(req.params.reportId || '');
  const db = getDb();
  const existing = db
    .prepare(
      `SELECT r.id, r.image_id, i.stored_filename
       FROM reports r
       JOIN uploaded_images i ON r.image_id = i.id
       WHERE r.id = ? AND r.user_id = ?`
    )
    .get(reportId, req.user!.id) as
    | { id: string; image_id: string; stored_filename: string }
    | undefined;

  if (!existing) {
    return res.status(404).json({ error: 'Verification report not found.' });
  }

  db.prepare('DELETE FROM reports WHERE id = ? AND user_id = ?').run(reportId, req.user!.id);

  // Clean up orphaned uploaded image safely if no other reports reference it.
  const refs = db
    .prepare('SELECT COUNT(*) AS cnt FROM reports WHERE image_id = ?')
    .get(existing.image_id) as { cnt: number };
  if (refs.cnt === 0) {
    db.prepare('DELETE FROM uploaded_images WHERE id = ? AND user_id = ?').run(existing.image_id, req.user!.id);
    const filePath = resolveSafeUploadPath(existing.stored_filename);
    if (filePath && fs.existsSync(filePath)) {
      try {
        fs.unlinkSync(filePath);
      } catch {
        // Non-fatal filesystem cleanup warning.
      }
    }
  }

  return res.json({ deleted: true, verificationId: reportId });
});

// -----------------------------------------------------------------------------
// Dashboard Stats
// -----------------------------------------------------------------------------
router.get('/dashboard/stats', requireAuth, (req: AuthenticatedRequest, res) => {
  const db = getDb();
  const rows = db
    .prepare(
      `SELECT r.id, r.caption, r.verdict, r.confidence_score, r.severity, r.created_at,
              i.id AS image_id, i.original_filename
       FROM reports r
       JOIN uploaded_images i ON r.image_id = i.id
       WHERE r.user_id = ?
       ORDER BY r.created_at DESC`
    )
    .all(req.user!.id) as Array<Record<string, unknown>>;

  let trueCount = 0;
  let misleadingCount = 0;
  let falseCount = 0;
  let insufficientCount = 0;
  let totalConfidence = 0;

  for (const row of rows) {
    const v = String(row.verdict);
    if (v === 'TRUE') trueCount += 1;
    else if (v === 'MISLEADING') misleadingCount += 1;
    else if (v === 'FALSE') falseCount += 1;
    else insufficientCount += 1;
    totalConfidence += Number(row.confidence_score || 0);
  }

  const totalAnalyzed = rows.length;
  const averageConfidence = totalAnalyzed > 0 ? Math.round(totalConfidence / totalAnalyzed) : 0;

  // Build 7-day real activity series ending today
  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const weeklyActivity: DashboardStats['weeklyActivity'] = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() - i);
    const isoDate = d.toISOString().slice(0, 10);
    const matching = rows.filter((r) => String(r.created_at).slice(0, 10) === isoDate);
    const avg =
      matching.length > 0
        ? Math.round(matching.reduce((s, r) => s + Number(r.confidence_score || 0), 0) / matching.length)
        : 0;
    weeklyActivity.push({
      day: dayNames[d.getDay()],
      date: isoDate,
      count: matching.length,
      avgConfidence: avg,
    });
  }

  const confidenceTrend = rows
    .slice(0, 10)
    .reverse()
    .map((r, idx) => ({
      label: `#${idx + 1}`,
      score: Number(r.confidence_score || 0),
      verdict: String(r.verdict) as VerdictType,
    }));

  const providers = getProviderStatus();
  const dbReady = checkDatabaseHealth();
  const readyCount = [dbReady, true, providers.geminiConfigured, providers.geminiConfigured].filter(Boolean).length;

  const stats: DashboardStats = {
    totalAnalyzed,
    trueCount,
    misleadingCount,
    falseCount,
    insufficientCount,
    averageConfidence,
    recentReports: rows.slice(0, 5).map((r) => ({
      verificationId: String(r.id),
      caption: String(r.caption),
      originalFilename: String(r.original_filename),
      verdict: String(r.verdict) as VerdictType,
      severity: String(r.severity) as SeverityType,
      confidenceScore: Number(r.confidence_score),
      createdAt: String(r.created_at),
      previewUrl: `/api/verify/file/${String(r.image_id)}`,
    })),
    verdictDistribution: [
      { name: 'True', key: 'TRUE', value: trueCount, color: '#10b981' },
      { name: 'Misleading', key: 'MISLEADING', value: misleadingCount, color: '#f59e0b' },
      { name: 'False', key: 'FALSE', value: falseCount, color: '#ef4444' },
      { name: 'Insufficient', key: 'INSUFFICIENT_EVIDENCE', value: insufficientCount, color: '#64748b' },
    ],
    weeklyActivity,
    confidenceTrend,
    systemReadiness: {
      databaseReady: dbReady,
      exifEngineReady: true,
      visionEngineReady: providers.geminiConfigured,
      searchGroundingReady: providers.geminiConfigured,
      readinessPercent: Math.round((readyCount / 4) * 100),
    },
  };

  return res.json(stats);
});

export default router;
