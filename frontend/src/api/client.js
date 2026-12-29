// If VITE_API_BASE_URL is set, use it directly.
// Otherwise stay same-origin so Vite's /api proxy handles cookies cleanly in dev without CORS issues.
const RAW_BASE = (import.meta.env.VITE_API_BASE_URL || '').trim().replace(/\/$/, '');
const RAW_WS_BASE = (import.meta.env.VITE_WS_BASE_URL || '').trim().replace(/\/+$/, '');
export const API_BASE_URL = RAW_BASE;
export const DISPLAY_API_BASE = RAW_BASE || 'http://localhost:3001';
export const GOOGLE_CLIENT_ID = (import.meta.env.VITE_GOOGLE_CLIENT_ID || '').trim();

export function getWsBaseUrl() {
  return (RAW_WS_BASE || RAW_BASE || 'http://localhost:3001')
    .replace(/^http/i, 'ws')
    .replace(/\/+$/, '');
}

export function getWebSocketUrl() {
  return `${getWsBaseUrl()}/ws/sms-device`;
}

export function getWebSocketEndpoint() {
  return `${getWebSocketUrl()}?key=<DEVICE_KEY>`;
}

export function getDisplayWsHost() {
  return getWsBaseUrl().replace(/^wss?:\/\//i, '');
}

export function buildDeviceQrPayload(deviceKey) {
  return JSON.stringify({
    v: 1,
    wsUrl: getWebSocketUrl(),
    key: deviceKey,
  });
}

export const STATUS_ERROR_HINTS = {
  400: 'Invalid request input or expired/incorrect OTP.',
  401: 'Authentication required or invalid/revoked API key.',
  403: 'Project is inactive or you do not have access.',
  404: 'Requested resource was not found.',
  409: 'Conflict — connect an online Android SMS relay device first.',
  429: 'Maximum verification attempts exceeded. Request a new OTP.',
  503: 'No online Android SMS relay device socket is currently open.',
};

async function parseResponse(res) {
  const text = await res.text();
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return { message: text };
  }
}

function buildApiError(res, data) {
  const serverMessage = data?.message || data?.error;
  const isProxyDown =
    !RAW_BASE && [502, 503, 504].includes(res.status) && !serverMessage;

  const message =
    serverMessage ||
    (isProxyDown
      ? 'Cannot reach the Relay-Otp backend server. Make sure it is running.'
      : STATUS_ERROR_HINTS[res.status] || `Request failed (${res.status})`);

  const err = new Error(message);
  err.status = res.status;
  err.data = data;
  return err;
}

/**
 * Shared fetch wrapper for cookie-authenticated dashboard endpoints.
 * Sends `credentials: 'include'` on every request so httpOnly JWT cookies work.
 */
export async function apiFetch(path, options = {}) {
  let res;
  try {
    res = await fetch(`${API_BASE_URL}${path}`, {
      credentials: 'include',
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(options.headers || {}),
      },
    });
  } catch {
    const err = new Error(
      `Network error: could not reach ${API_BASE_URL || 'the backend proxy'}. Verify the server is running and CORS allows this origin.`
    );
    err.status = 0;
    throw err;
  }

  const data = await parseResponse(res);
  if (!res.ok) {
    throw buildApiError(res, data);
  }
  return data;
}

/**
 * Shared fetch wrapper for live OTP gateway calls (`/api/v1/otp/*`).
 * Authenticates via the `x-api-key` header (no Bearer token or cookies required).
 */
export async function otpFetch(path, { apiKey, method = 'GET', body } = {}) {
  let res;
  try {
    res = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(apiKey ? { 'x-api-key': apiKey.trim() } : {}),
      },
      ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
    });
  } catch {
    const err = new Error(
      `Network error: could not reach ${API_BASE_URL || 'the backend proxy'}. Verify the server is running.`
    );
    err.status = 0;
    throw err;
  }

  const data = await parseResponse(res);
  if (!res.ok) {
    throw buildApiError(res, data);
  }
  return data;
}

/* ---------- Auth (`/api/user`) ---------- */
export const authApi = {
  google: (idToken) =>
    apiFetch('/api/user/google', {
      method: 'POST',
      body: JSON.stringify({ idToken }),
    }),
  me: () => apiFetch('/api/user/me', { method: 'GET' }),
  logout: () => apiFetch('/api/user/logout', { method: 'POST' }),
};

/* ---------- Projects (`/api/projects`) ---------- */
export const projectsApi = {
  list: () => apiFetch('/api/projects', { method: 'GET' }),
  create: (name) =>
    apiFetch('/api/projects', {
      method: 'POST',
      body: JSON.stringify({ name }),
    }),
};

/* ---------- API Keys (`/api/projects/:projectId/keys`) ---------- */
export const apiKeysApi = {
  list: (projectId) => apiFetch(`/api/projects/${projectId}/keys`, { method: 'GET' }),
  create: (projectId, name) =>
    apiFetch(`/api/projects/${projectId}/keys`, {
      method: 'POST',
      body: JSON.stringify({ name }),
    }),
  revoke: (projectId, keyId) =>
    apiFetch(`/api/projects/${projectId}/keys/${keyId}`, {
      method: 'DELETE',
    }),
};

/* ---------- Android Relay Devices (`/api/devices`) ---------- */
export const devicesApi = {
  list: () => apiFetch('/api/devices', { method: 'GET' }),
  pair: (label) =>
    apiFetch('/api/devices/pair', {
      method: 'POST',
      body: JSON.stringify({ label }),
    }),
  setActive: (deviceId, isActive) =>
    apiFetch(`/api/devices/${deviceId}/active`, {
      method: 'PATCH',
      body: JSON.stringify({ isActive }),
    }),
};

/* ---------- OTP Gateway (`/api/v1/otp`) ---------- */
export const otpApi = {
  send: (apiKey, { phone, ttlSeconds, template }) =>
    otpFetch('/api/v1/otp/send', {
      apiKey,
      method: 'POST',
      body: { phone, ttlSeconds, template },
    }),
  verify: (apiKey, { phone, otp }) =>
    otpFetch('/api/v1/otp/verify', {
      apiKey,
      method: 'POST',
      body: { phone, otp },
    }),
  status: (apiKey, phone) =>
    otpFetch(`/api/v1/otp/status?phone=${encodeURIComponent(phone)}`, {
      apiKey,
      method: 'GET',
    }),
};
