const API_BASE = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api/v1').replace(/\/$/, '');

function readCookie(name) {
  if (typeof document === 'undefined') return null;
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const match = document.cookie.match(new RegExp(`(?:^|; )${escaped}=([^;]*)`));
  return match ? decodeURIComponent(match[1]) : null;
}

let inMemoryAccessToken = null;
let inMemoryCsrfToken = null;

export function setAuthTokens({ accessToken, csrfToken } = {}) {
  if (accessToken !== undefined) inMemoryAccessToken = accessToken;
  if (csrfToken !== undefined) inMemoryCsrfToken = csrfToken;
}

export function clearAuthTokens() {
  inMemoryAccessToken = null;
  inMemoryCsrfToken = null;
}

export class ApiClientError extends Error {
  constructor(message, status, code, details) {
    super(message);
    this.name = 'ApiClientError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export async function apiRequest(path, options = {}) {
  const {
    method = 'GET',
    body,
    headers = {},
    isFormData = false,
    retryOnUnauthorized = true,
  } = options;

  const requestHeaders = { ...headers };

  if (!isFormData && body !== undefined) {
    requestHeaders['Content-Type'] = 'application/json';
  }

  if (inMemoryAccessToken) {
    requestHeaders.Authorization = `Bearer ${inMemoryAccessToken}`;
  }

  const isMutating = !['GET', 'HEAD', 'OPTIONS'].includes(method.toUpperCase());
  if (isMutating) {
    const csrf = inMemoryCsrfToken || readCookie('nb_csrf');
    if (csrf) {
      requestHeaders['X-CSRF-Token'] = csrf;
    }
  }

  const url = path.startsWith('http') ? path : `${API_BASE}${path.startsWith('/') ? '' : '/'}${path}`;

  let response;
  try {
    response = await fetch(url, {
      method,
      headers: requestHeaders,
      credentials: 'include',
      body: isFormData ? body : body !== undefined ? JSON.stringify(body) : undefined,
      cache: 'no-store',
    });
  } catch {
    throw new ApiClientError(
      'Unable to reach the NearBite server. Check that the API is running and reachable.',
      0,
      'NETWORK_ERROR'
    );
  }

  if (response.status === 401 && retryOnUnauthorized && !path.includes('/auth/login') && !path.includes('/auth/refresh')) {
    try {
      const refreshRes = await fetch(`${API_BASE}/auth/refresh`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
      });
      if (refreshRes.ok) {
        const refreshJson = await refreshRes.json();
        setAuthTokens({
          accessToken: refreshJson.data?.accessToken,
          csrfToken: refreshJson.data?.csrfToken,
        });
        return apiRequest(path, { ...options, retryOnUnauthorized: false });
      }
    } catch {
      // fall through to original error
    }
  }

  let payload = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  if (!response.ok || payload?.success === false) {
    const message = payload?.error?.message || `Request failed (${response.status})`;
    throw new ApiClientError(message, response.status, payload?.error?.code, payload?.error?.details);
  }

  return payload?.data ?? payload;
}

export function buildQueryString(params = {}) {
  const sp = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '' && value !== false) {
      sp.set(key, String(value));
    }
  });
  const str = sp.toString();
  return str ? `?${str}` : '';
}

export function getApiBaseUrl() {
  return API_BASE;
}
