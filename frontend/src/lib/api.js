const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');

async function request(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  });

  const text = await res.text();
  let data = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = { message: text };
    }
  }

  if (!res.ok) {
    const isProxyOffline =
      !API_BASE &&
      [500, 502, 503, 504].includes(res.status) &&
      !data?.message;

    const fallbackMsg = isProxyOffline
      ? 'Cannot reach backend API at http://localhost:3000. Start your backend server and try again.'
      : `Request failed (${res.status})`;

    const error = new Error(data?.message || fallbackMsg);
    error.status = res.status;
    error.data = data;
    throw error;
  }

  return data;
}

/**
 * Exchange a Google Identity Services ID token for an httpOnly JWT session cookie.
 * Matches backend route: POST /api/user/google { idToken }
 */
export function loginWithGoogle(idToken) {
  return request('/api/user/google', {
    method: 'POST',
    body: JSON.stringify({ idToken }),
  });
}

/**
 * Fetch the currently authenticated user using the httpOnly `token` cookie.
 * Matches backend route: GET /api/user/me
 */
export function getCurrentUser() {
  return request('/api/user/me', {
    method: 'GET',
  });
}

/**
 * Clear the httpOnly `token` cookie on the backend.
 * Matches backend route: POST /api/user/logout
 */
export function logoutUser() {
  return request('/api/user/logout', {
    method: 'POST',
  });
}

export const API_ENDPOINTS = {
  googleAuth: `${API_BASE}/api/user/google`,
  me: `${API_BASE}/api/user/me`,
  logout: `${API_BASE}/api/user/logout`,
};

export const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID || '';
