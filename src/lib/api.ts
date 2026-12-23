import type {
  AuthUser,
  ChatVerifyResponse,
  DashboardStats,
  HealthResponse,
  HistoryRow,
  UploadResponse,
  VerificationReport,
} from '../types';

// Keep auth token strictly in JS memory rather than localStorage/sessionStorage.
let memoryToken: string | null = null;

export function setAuthToken(token: string | null): void {
  memoryToken = token;
}

export function getAuthToken(): string | null {
  return memoryToken;
}

export class ApiError extends Error {
  status: number;
  code?: string;
  constructor(message: string, status: number, code?: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

const API_BASE = ((import.meta.env.VITE_API_BASE_URL as string | undefined) || '')
  .trim()
  .replace(/\/+$/, '');

function resolveApiUrl(path: string): string {
  if (/^https?:\/\//i.test(path)) return path;
  return `${API_BASE}${path}`;
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers);
  if (memoryToken) {
    headers.set('Authorization', `Bearer ${memoryToken}`);
  }
  if (options.body && !(options.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  let res: Response;
  try {
    res = await fetch(resolveApiUrl(path), {
      ...options,
      headers,
    });
  } catch {
    throw new ApiError(
      'Unable to reach the VeritasAI backend API. Check your connection or backend server URL.',
      0
    );
  }

  if (!res.ok) {
    let errorMsg = `Request failed (${res.status})`;
    let code: string | undefined;
    const contentType = res.headers.get('content-type') || '';
    if (contentType.includes('application/json')) {
      try {
        const errData = (await res.json()) as { error?: string; code?: string };
        if (errData.error) errorMsg = errData.error;
        if (errData.code) code = errData.code;
      } catch {
        // Fallback status text
      }
    } else if (res.status === 404) {
      errorMsg =
        'Backend API endpoint not found (404). This static deployment is missing the Express API server — host the full-stack server (or set VITE_API_BASE_URL to your running backend URL).';
    }
    throw new ApiError(errorMsg, res.status, code);
  }

  return (await res.json()) as T;
}

export const api = {
  health: () => request<HealthResponse>('/api/health'),

  register: (payload: { email: string; displayName: string; password: string }) =>
    request<{ token: string; expiresAt: number; user: AuthUser }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  login: (payload: { email: string; password: string }) =>
    request<{ token: string; expiresAt: number; user: AuthUser }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  logout: () =>
    request<{ ok: boolean }>('/api/auth/logout', {
      method: 'POST',
    }),

  me: () => request<{ user: AuthUser }>('/api/auth/me'),

  updateProfile: (payload: { displayName?: string; themePreference?: 'dark' | 'light' }) =>
    request<{ user: AuthUser }>('/api/auth/profile', {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  uploadImage: (file: File) => {
    const formData = new FormData();
    formData.append('image', file);
    return request<UploadResponse>('/api/verify/upload', {
      method: 'POST',
      body: formData,
    });
  },

  analyzeImage: (payload: { imageId: string; caption: string; sourceUrl?: string }) =>
    request<{ report: VerificationReport }>('/api/verify/analyze', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getHistory: (params?: { q?: string; verdict?: string }) => {
    const search = new URLSearchParams();
    if (params?.q) search.set('q', params.q);
    if (params?.verdict && params.verdict !== 'ALL') search.set('verdict', params.verdict);
    const qs = search.toString();
    return request<{ reports: HistoryRow[]; total: number }>(`/api/verify/history${qs ? `?${qs}` : ''}`);
  },

  getReport: (reportId: string) =>
    request<{ report: VerificationReport }>(`/api/verify/${encodeURIComponent(reportId)}`),

  deleteReport: (reportId: string) =>
    request<{ deleted: boolean; verificationId: string }>(`/api/verify/${encodeURIComponent(reportId)}`, {
      method: 'DELETE',
    }),

  getDashboardStats: () => request<DashboardStats>('/api/dashboard/stats'),

  chatVerify: (payload: {
    message: string;
    history: Array<{ role: 'user' | 'assistant'; content: string }>;
    reportId?: string;
  }) =>
    request<ChatVerifyResponse>('/api/chat/verify', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
};

export async function fetchAuthorizedImageBlobUrl(previewUrl: string): Promise<string> {
  const headers = new Headers();
  if (memoryToken) {
    headers.set('Authorization', `Bearer ${memoryToken}`);
  }
  const res = await fetch(resolveApiUrl(previewUrl), { headers });
  if (!res.ok) {
    throw new Error('Could not load image preview');
  }
  const blob = await res.blob();
  return URL.createObjectURL(blob);
}

export function formatVerdictLabel(verdict: string): string {
  switch (verdict) {
    case 'TRUE':
      return 'True';
    case 'MISLEADING':
      return 'Misleading';
    case 'FALSE':
      return 'False';
    case 'INSUFFICIENT_EVIDENCE':
    default:
      return 'Insufficient Evidence';
  }
}

export function getVerdictColorClass(verdict: string): string {
  switch (verdict) {
    case 'TRUE':
      return 'text-emerald-600 dark:text-emerald-400';
    case 'MISLEADING':
      return 'text-amber-600 dark:text-amber-400';
    case 'FALSE':
      return 'text-rose-600 dark:text-rose-400';
    default:
      return 'text-slate-600 dark:text-slate-400';
  }
}

export function getSeverityColorClass(severity: string): string {
  switch (severity) {
    case 'CRITICAL':
      return 'text-rose-600 dark:text-rose-400';
    case 'HIGH':
      return 'text-orange-600 dark:text-orange-400';
    case 'MEDIUM':
      return 'text-amber-600 dark:text-amber-400';
    default:
      return 'text-sky-600 dark:text-sky-400';
  }
}

export function formatDateShort(iso: string): string {
  try {
    const d = new Date(iso);
    return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
  } catch {
    return iso;
  }
}

export function formatDateCompact(iso: string): { day: string; month: string } {
  try {
    const d = new Date(iso);
    return {
      day: d.toLocaleDateString(undefined, { day: '2-digit' }),
      month: d.toLocaleDateString(undefined, { month: 'short' }).toUpperCase(),
    };
  } catch {
    return { day: '--', month: '---' };
  }
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function safeExternalHref(rawUrl: string): string | null {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}
