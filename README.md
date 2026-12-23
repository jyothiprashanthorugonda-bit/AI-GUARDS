# VeritasAI

**Verify What You See. Trust What You Share.**

VeritasAI is a full-stack multimodal image verification web application that combines EXIF metadata forensics, computer vision, OCR, NLP claim extraction, live web-grounded evidence retrieval, and explainable verdict classification.

## Implemented Features

- **Landing Page**: Overview of the 4-stage pipeline, four verdict definitions, technology stack, and five-module architecture.
- **Authentication**: Account registration, sign in, sign out, profile updates, and owner-isolated storage (`crypto.scrypt` hashing + per-user salt + HMAC-SHA256 Bearer tokens held in browser memory).
- **Dashboard**: Real-time SQLite-backed counts, verdict distribution ring, heuristic confidence gauge, weekly activity capsule bar chart, confidence trend curve, shortcuts, report timeline, and live engine readiness bars.
- **Image Verification Workspace**: Drag-and-drop or file picker upload (JPG, JPEG, PNG, WebP up to 10 MB), magic-byte validation, immediate EXIF/GPS extraction, caption and optional source URL inputs, staged analysis indicator, and reset.
- **Explainable Verification Report**: Final verdict (`TRUE`, `MISLEADING`, `FALSE`, `INSUFFICIENT_EVIDENCE`), severity (`LOW`, `MEDIUM`, `HIGH`, `CRITICAL`), transparent confidence score breakdown, discrepancy list, temporal/geographical/contextual analyses, clickable web evidence with publisher credibility scoring, EXIF metadata, computer vision/OCR, NLP claims/entities, known limitations, and JSON report export.
- **Verification History**: Search, verdict filter, report previews, detail view, and inline two-step deletion with safe orphan image cleanup.
- **Settings**: Display name update, persistent dark/light theme selection, live module readiness, and sign out.

## Architecture

- **Frontend**: React 19, TypeScript, Tailwind CSS v4 (dark & light themes), Framer Motion, Recharts, Lucide Icons.
- **Backend (`server.ts` & `server/`)**: Express full-stack server with modular subsystems:
  - `server/core/` — Configuration, `scrypt` password hashing, HMAC tokens, magic-byte validation, path confinement, SSRF URL check, rate limiting.
  - `server/database/` — Built-in Node SQLite (`node:sqlite`, WAL mode, foreign keys, parameterized prepared statements).
  - `server/metadata/` — `exifr` metadata extraction, binary header dimension fallback, editing software signatures, optional Nominatim reverse geocoding.
  - `server/vision/` — Server-side `@google/genai` Interactions API (`gemini-helium`) for multimodal vision/OCR, NLP claim extraction, Google Search grounding, and structured verdict synthesis.
  - `server/evidence/` — Transparent publisher/domain credibility assessment.
  - `server/reporting/` — Structured Deliverable 5 JSON report builder.
  - `server/api/` — REST routes (`/api/health`, `/api/auth/*`, `/api/verify/*`, `/api/dashboard/stats`).

## Environment Variables

Configure via `.env` or AI Studio **Settings > Secrets**:

- `GEMINI_API_KEY`: Required for multimodal vision, OCR, NLP claim extraction, web search grounding, and verdict synthesis.
- `APP_URL`: Optional hosted URL used for origin checks.
- `VERITASAI_DB_PATH`: Optional path to SQLite database file (defaults to `data/veritasai.sqlite`).
- Optional adapter placeholders documented in `.env.example`: `GOOGLE_CUSTOM_SEARCH_API_KEY`, `GOOGLE_CUSTOM_SEARCH_CX`, `GOOGLE_CLOUD_VISION_API_KEY`, `OPENAI_API_KEY`, `REVERSE_IMAGE_SEARCH_API_KEY`.

## Running Locally

```bash
npm install
npm run dev
```

For production:

```bash
npm run build
npm start
```

## Five-Member Module Mapping

1. **Member 1**: Frontend UI, Bento Dashboard, Dual Themes (`src/pages/`, `src/components/`)
2. **Member 2**: Backend API, SQLite Schema & Authentication (`server/api/`, `server/database/`, `server/core/`)
3. **Member 3**: EXIF Metadata, Geolocation & Vision/OCR (`server/metadata/`, `server/vision/`)
4. **Member 4**: NLP Claim Extraction & Web Evidence Retrieval (`server/vision/gemini.ts`, `server/evidence/`)
5. **Member 5**: Multimodal Reasoning, Verdict Engine & Reporting (`server/reporting/`, `server/vision/gemini.ts`)

## Known Limitations

- Social media platforms typically strip EXIF camera metadata and GPS tags during re-compression.
- Confidence scores are weighted heuristic indicators of evidence quality and consistency, not calibrated statistical probabilities.
- Without `GEMINI_API_KEY`, local EXIF extraction still functions while AI verification explicitly reports the missing key rather than fabricating verdicts or sources.
