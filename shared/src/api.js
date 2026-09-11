/**
 * createApiClient — factory that returns a typed fetch wrapper bound to a portal's token key.
 * Each portal calls this once with its own TOKEN_KEY and re-exports the result.
 */
export function createApiClient(tokenKey) {
  const BASE = import.meta.env.VITE_API_BASE_URL || '';

  return async function apiFetch(path, options = {}, skipDefaultHeaders = false) {
    const token = localStorage.getItem(tokenKey);
    const headers = skipDefaultHeaders
      ? { ...options.headers }
      : { 'Content-Type': 'application/json', ...options.headers };

    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const res = await fetch(`${BASE}${path}`, { ...options, headers });

    // 401 = missing / expired / invalid token → the session is over, bounce to login.
    // 403 is an authorization failure on a *specific* action (e.g. "you cannot change
    // your own role") — the session is still valid, so let the caller handle it.
    if (res.status === 401 &&
        !path.includes('/api/auth/login') &&
        window.location.pathname !== '/login') {
      localStorage.removeItem(tokenKey);
      window.location.replace('/login');
      return new Promise(() => {});
    }

    // Read the body once: an empty 200/204 (e.g. some DELETEs) is fine, and a
    // non-JSON error body can still become the message.
    const raw = await res.text();
    let data = null;
    if (raw) {
      try { data = JSON.parse(raw); } catch { data = null; }
    }

    if (!res.ok) {
      // Endpoints answer errors as { message } (ErrorResponse) or { error }.
      const plain = !data && raw && raw.length <= 200 ? raw : '';
      const err = new Error((data && (data.message || data.error)) || plain || `API error ${res.status}`);
      err.status = res.status;
      err.body = data;
      throw err;
    }

    return data ?? (raw || null);
  };
}
