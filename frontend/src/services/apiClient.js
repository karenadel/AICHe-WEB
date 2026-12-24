// ============================================================
// CENTRAL API CLIENT
// Base URL comes from VITE_API_BASE_URL (see .env.example).
// Attaches the OAuth2 bearer token to protected requests and
// clears the session when the backend rejects an expired token.
// ============================================================

export const DEFAULT_API_BASE_URL = 'https://aiche-8ajx.vercel.app';

export const TOKEN_STORAGE_KEY = 'aiche.accessToken.v1';
export const UNAUTHORIZED_EVENT = 'aiche:unauthorized';

let memoryToken = null;

function resolveBaseUrl() {
  const configured =
    (typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.VITE_API_BASE_URL) ||
    '';
  return String(configured || DEFAULT_API_BASE_URL).replace(/\/+$/, '');
}

export function getApiBaseUrl() {
  return resolveBaseUrl();
}

function tokenStorage() {
  try {
    return globalThis.sessionStorage || null;
  } catch {
    return null;
  }
}

export function getAccessToken() {
  try {
    const storage = tokenStorage();
    const stored = storage?.getItem(TOKEN_STORAGE_KEY);
    if (stored) return stored;
  } catch {
    // In-memory fallback below.
  }
  return memoryToken;
}

export function setAccessToken(token) {
  memoryToken = token || null;
  try {
    const storage = tokenStorage();
    if (!storage) return;
    if (memoryToken) storage.setItem(TOKEN_STORAGE_KEY, memoryToken);
    else storage.removeItem(TOKEN_STORAGE_KEY);
  } catch {
    // Keep the in-memory token when storage is unavailable.
  }
}

export function clearAccessToken() {
  setAccessToken(null);
}

export class ApiError extends Error {
  constructor(message, { status = 0, details = null } = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.details = details;
  }
}

function errorMessage(status, payload, statusText) {
  const detail = payload && typeof payload === 'object' ? payload.detail : null;
  if (typeof detail === 'string' && detail.trim()) return detail;
  if (Array.isArray(detail)) {
    const joined = detail
      .map((entry) => (entry && typeof entry.msg === 'string' ? entry.msg : ''))
      .filter(Boolean)
      .join(', ');
    if (joined) return joined;
  }
  if (typeof payload === 'string' && payload.trim()) return payload;
  return statusText ? `${status} ${statusText}` : `Request failed (${status})`;
}

/**
 * Performs a JSON/form request against the backend API.
 * @param {string} path - API path beginning with /api/...
 * @param {object} options
 * @param {string} [options.method]
 * @param {object} [options.body] - JSON body (ignored when form is provided)
 * @param {Record<string,string>|URLSearchParams} [options.form] - form-urlencoded body
 * @param {boolean} [options.auth=true] - attach bearer token
 * @param {AbortSignal} [options.signal]
 */
export async function apiRequest(
  path,
  { method = 'GET', body, form, auth = true, headers = {}, signal } = {},
) {
  const url = `${resolveBaseUrl()}${path.startsWith('/') ? path : `/${path}`}`;
  const requestHeaders = { Accept: 'application/json', ...headers };
  const token = getAccessToken();
  const sentToken = Boolean(auth && token);
  if (sentToken) requestHeaders.Authorization = `Bearer ${token}`;

  let requestBody;
  if (form !== undefined && form !== null) {
    requestHeaders['Content-Type'] = 'application/x-www-form-urlencoded';
    requestBody = form instanceof URLSearchParams ? form.toString() : new URLSearchParams(form).toString();
  } else if (body !== undefined && body !== null) {
    requestHeaders['Content-Type'] = 'application/json';
    requestBody = JSON.stringify(body);
  }

  let response;
  try {
    response = await fetch(url, {
      method,
      headers: requestHeaders,
      body: requestBody,
      signal,
    });
  } catch (cause) {
    if (cause?.name === 'AbortError') throw cause;
    throw new ApiError('Unable to reach the backend service. Check your connection and try again.', {
      status: 0,
      details: cause,
    });
  }

  const raw = response.status === 204 ? '' : await response.text();
  let payload = null;
  if (raw) {
    try {
      payload = JSON.parse(raw);
    } catch {
      payload = raw;
    }
  }

  if (!response.ok) {
    if (response.status === 401 && sentToken) {
      clearAccessToken();
      try {
        globalThis.dispatchEvent?.(new CustomEvent(UNAUTHORIZED_EVENT));
      } catch {
        // Event dispatch is best-effort (non-browser environments).
      }
    }
    throw new ApiError(errorMessage(response.status, payload, response.statusText), {
      status: response.status,
      details: payload,
    });
  }

  return payload;
}

export function apiGet(path, options = {}) {
  return apiRequest(path, { ...options, method: 'GET' });
}

export function apiPost(path, body, options = {}) {
  return apiRequest(path, { ...options, method: 'POST', body });
}

export function apiPut(path, body, options = {}) {
  return apiRequest(path, { ...options, method: 'PUT', body });
}

export function apiDelete(path, options = {}) {
  return apiRequest(path, { ...options, method: 'DELETE' });
}
