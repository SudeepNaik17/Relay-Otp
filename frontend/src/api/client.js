// Shared API client for Relay-Otp.
// Cookie-authenticated dashboard routes use `credentials: 'include'`.
// Live OTP gateway routes (`/api/v1/otp/*`) use the `x-api-key` header.

const RAW_BASE = (import.meta.env.VITE_API_BASE_URL || '').trim().replace(/\/+$/, '');
const RAW_WS_BASE = (import.meta.env.VITE_WS_BASE_URL || '').trim().replace(/\/+$/, '');

export const API_BASE_URL = RAW_BASE;
export const DISPLAY_API_BASE = RAW_BASE || 'http://localhost:3000';
export const GOOGLE_CLIENT_ID = (import.meta.env.VITE_GOOGLE_CLIENT_ID || '').trim();

export function getWsBaseUrl() {
  return (RAW_WS_BASE || RAW_BASE || 'http://localhost:3000')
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

export function buildDeviceQrPayload(deviceKey, customWsUrl) {
  return JSON.stringify({
    v: 1,
    wsUrl: (customWsUrl || getWebSocketUrl()).trim(),
    key: deviceKey,
  });
}

export const STATUS_ERROR_HINTS = {
  400: 'Invalid input, missing parameter, or expired/incorrect OTP code.',
  401: 'Authentication required, or API key is invalid or revoked.',
  403: 'Project is inactive or inaccessible for the supplied key.',
  404: 'Resource not found (project, device, or active OTP record).',
  409: 'Conflict — connect an online Android relay device before generating a key.',
  429: 'Maximum verification attempts exceeded (5 attempts per OTP). Request a new code.',
  503: 'No online Android relay WebSocket socket is currently open to send SMS.',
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
  const isProxyOffline =
    !RAW_BASE && [502, 503, 504].includes(res.status) && !serverMessage;

  const message =
    serverMessage ||
    (isProxyOffline
      ? 'Cannot reach the Relay-Otp backend server. Start the backend and retry.'
      : STATUS_ERROR_HINTS[res.status] || `Request failed (${res.status}).`);

  const err = new Error(message);
  err.status = res.status;
  err.data = data;
  return err;
}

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
      `Network error reaching ${API_BASE_URL || 'the backend proxy'}. Verify the server is running.`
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
      `Network error reaching ${API_BASE_URL || 'the backend proxy'}. Verify the server is running.`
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

export const authApi = {
  google: (idToken) =>
    apiFetch('/api/user/google', {
      method: 'POST',
      body: JSON.stringify({ idToken }),
    }),
  me: () => apiFetch('/api/user/me', { method: 'GET' }),
  logout: () => apiFetch('/api/user/logout', { method: 'POST' }),
};

export const projectsApi = {
  list: () => apiFetch('/api/projects', { method: 'GET' }),
  create: (name) =>
    apiFetch('/api/projects', {
      method: 'POST',
      body: JSON.stringify({ name }),
    }),
  update: (projectId, name) =>
    apiFetch(`/api/projects/${projectId}`, {
      method: 'PATCH',
      body: JSON.stringify({ name }),
    }),
  remove: (projectId) =>
    apiFetch(`/api/projects/${projectId}`, {
      method: 'DELETE',
    }),
};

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
  remove: (projectId, keyId) =>
    apiFetch(`/api/projects/${projectId}/keys/${keyId}/permanent`, {
      method: 'DELETE',
    }),
};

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
  remove: (deviceId) =>
    apiFetch(`/api/devices/${deviceId}`, {
      method: 'DELETE',
    }),
};

export async function otpRawRequest(path, { apiKey, method = 'GET', body } = {}) {
  const start = performance.now();
  const url = `${API_BASE_URL}${path}`;
  let res;
  try {
    res = await fetch(url, {
      method,
      headers: {
        ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...(apiKey ? { 'x-api-key': apiKey.trim() } : {}),
      },
      ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
    });
  } catch {
    const latencyMs = Math.round(performance.now() - start);
    return {
      ok: false,
      status: 0,
      statusText: 'Network Error',
      latencyMs,
      headers: {},
      data: {
        error: `Network error reaching ${API_BASE_URL || 'the backend proxy'}. Verify the server is running.`,
      },
    };
  }

  const latencyMs = Math.round(performance.now() - start);
  const data = await parseResponse(res);
  const headers = {};
  res.headers.forEach((value, key) => {
    headers[key] = value;
  });

  return {
    ok: res.ok,
    status: res.status,
    statusText: res.statusText || (res.ok ? 'OK' : 'Error'),
    latencyMs,
    headers,
    data,
  };
}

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
  relayStatus: (apiKey) =>
    otpFetch('/api/v1/otp/relay-status', {
      apiKey,
      method: 'GET',
    }),
  sendRaw: (apiKey, { phone, ttlSeconds, template }) =>
    otpRawRequest('/api/v1/otp/send', {
      apiKey,
      method: 'POST',
      body: { phone, ttlSeconds, template },
    }),
  verifyRaw: (apiKey, { phone, otp }) =>
    otpRawRequest('/api/v1/otp/verify', {
      apiKey,
      method: 'POST',
      body: { phone, otp },
    }),
  statusRaw: (apiKey, phone) =>
    otpRawRequest(`/api/v1/otp/status?phone=${encodeURIComponent(phone)}`, {
      apiKey,
      method: 'GET',
    }),
  relayStatusRaw: (apiKey) =>
    otpRawRequest('/api/v1/otp/relay-status', {
      apiKey,
      method: 'GET',
    }),
};
