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

/**
 * createDownloader — authenticated file download (e.g. CSV statements) that
 * saves under the server's Content-Disposition filename. Resolves with
 * { filename, rows } (rows from X-Row-Count when the server sends it).
 */
export function createDownloader(tokenKey) {
  const BASE = import.meta.env.VITE_API_BASE_URL || '';

  return async function download(path, fallbackName = 'download.csv') {
    const token = localStorage.getItem(tokenKey);
    const res = await fetch(`${BASE}${path}`, { headers: token ? { Authorization: `Bearer ${token}` } : {} });

    if (res.status === 401 && window.location.pathname !== '/login') {
      localStorage.removeItem(tokenKey);
      window.location.replace('/login');
      return new Promise(() => {});
    }
    if (!res.ok) {
      let message = `Download failed (${res.status})`;
      try {
        const data = JSON.parse(await res.text());
        message = data.message || data.error || message;
      } catch { /* not JSON */ }
      const err = new Error(message);
      err.status = res.status;
      throw err;
    }

    const blob = await res.blob();
    const disposition = res.headers.get('Content-Disposition') || '';
    const match = /filename\*?=(?:UTF-8'')?"?([^";]+)"?/i.exec(disposition);
    const filename = match ? decodeURIComponent(match[1]) : fallbackName;

    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);

    const rows = Number(res.headers.get('X-Row-Count'));
    return { filename, rows: Number.isFinite(rows) ? rows : null };
  };
}

/**
 * toQuery — `?a=1&b=x` from an object, skipping empty values and the 'ALL'
 * pseudo-filter. Used by the paged admin lists.
 */
export function toQuery(params) {
  const u = new URLSearchParams();
  Object.entries(params || {}).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '' && v !== 'ALL') u.append(k, String(v));
  });
  const s = u.toString();
  return s ? `?${s}` : '';
}
