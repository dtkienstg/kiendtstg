const STORAGE_KEY = 'nep_song_api_base_url';

const ENV_API_BASE =
  typeof import.meta !== 'undefined' &&
  import.meta.env &&
  typeof import.meta.env.VITE_API_BASE_URL === 'string'
    ? import.meta.env.VITE_API_BASE_URL.trim().replace(/\/+$/, '')
    : '';

export function normalizeApiBaseUrl(raw: string): string | null {
  const trimmed = raw.trim().replace(/\/+$/, '');
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    const isLocalhost =
      parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1';
    if (parsed.protocol === 'https:' || (parsed.protocol === 'http:' && isLocalhost)) {
      return `${parsed.protocol}//${parsed.host}`;
    }
    return null;
  } catch {
    return null;
  }
}

export function getCustomApiBaseUrl(): string {
  if (typeof window === 'undefined') return '';
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY) || '';
    return normalizeApiBaseUrl(saved) || '';
  } catch {
    return '';
  }
}

export function setCustomApiBaseUrl(raw: string): boolean {
  if (typeof window === 'undefined') return false;
  const normalized = normalizeApiBaseUrl(raw);
  if (normalized === null) return false;
  try {
    if (!normalized) {
      window.localStorage.removeItem(STORAGE_KEY);
    } else {
      window.localStorage.setItem(STORAGE_KEY, normalized);
    }
    return true;
  } catch {
    return false;
  }
}

export function getActiveApiBase(): string {
  return ENV_API_BASE || getCustomApiBaseUrl();
}

export function hasExternalApiBase(): boolean {
  return getActiveApiBase().length > 0;
}

export function getApiUrl(path: string): string {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const base = getActiveApiBase();
  return base ? `${base}${normalizedPath}` : normalizedPath;
}

export function isStaticHostWithoutApi(): boolean {
  if (hasExternalApiBase()) return false;
  if (typeof window === 'undefined') return false;
  const host = window.location.hostname.toLowerCase();
  return host.endsWith('.github.io');
}
