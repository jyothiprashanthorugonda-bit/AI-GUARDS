import express from 'express';
import apiRouter from './api/routes.ts';
import { ensureRuntimeDirectories } from './core/config.ts';
import { getDb } from './database/db.ts';

export function createApiApp(): express.Express {
  ensureRuntimeDirectories();
  getDb(); // Initialize SQLite schema on boot.

  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  // Baseline security headers
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  // Strict origin-checked CORS (never wildcard on authenticated routes)
  app.use('/api', (req, res, next) => {
    const origin = req.headers.origin;
    const rawAllowed = [process.env.CORS_ORIGIN, process.env.APP_URL]
      .filter(Boolean)
      .join(',');
    const allowedOrigins = new Set(
      rawAllowed
        .split(',')
        .map((o) => o.trim().replace(/\/+$/, ''))
        .filter(Boolean)
    );
    const normalizedOrigin = origin ? origin.trim().replace(/\/+$/, '') : '';
    if (normalizedOrigin && allowedOrigins.has(normalizedOrigin)) {
      res.setHeader('Access-Control-Allow-Origin', origin!);
      res.setHeader('Vary', 'Origin');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
    }
    if (req.method === 'OPTIONS') {
      return res.sendStatus(204);
    }
    next();
  });

  app.use(express.json({ limit: '2mb' }));
  app.use('/api', apiRouter);

  // Unknown API route JSON 404
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  return app;
}
