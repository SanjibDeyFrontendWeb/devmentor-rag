/**
 * Tiny fetch wrapper. The session lives in an httpOnly cookie, so there is no
 * token to attach — the browser sends it automatically (same origin).
 */
export class ApiError extends Error {
  status;
  code;
  constructor(status, message, code = 'ERROR') {
    super(message);
    this.status = status;
    this.code = code;
  }
}
/** Global hook so a 401 anywhere logs the user out (set by AuthContext). */
let onUnauthorized = null;
export const setUnauthorizedHandler = (fn) => {
  onUnauthorized = fn;
};
async function request(method, url, body) {
  const isForm = body instanceof FormData;
  let res;
  try {
    res = await fetch(`/api${url}`, {
      method,
      credentials: 'same-origin',
      headers: body && !isForm ? { 'Content-Type': 'application/json' } : undefined,
      body: body === undefined ? undefined : isForm ? body : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, 'Network error — is the server running?', 'NETWORK');
  }
  const isJson = res.headers.get('content-type')?.includes('application/json');
  const data = isJson ? await res.json().catch(() => null) : null;
  if (!res.ok) {
    if (res.status === 401 && !url.startsWith('/auth/')) onUnauthorized?.();
    throw new ApiError(res.status, data?.error?.message ?? `Request failed (${res.status})`, data?.error?.code);
  }
  return data;
}
export const api = {
  get: (url) => request('GET', url),
  post: (url, body) => request('POST', url, body ?? {}),
  patch: (url, body) => request('PATCH', url, body),
  delete: (url) => request('DELETE', url),
  upload: (url, form) => request('POST', url, form),
  /** Raw response, for binary payloads like TTS audio. */
  async blob(url, body) {
    const res = await fetch(`/api${url}`, {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => null);
      throw new ApiError(res.status, data?.error?.message ?? 'Request failed', data?.error?.code);
    }
    return res.blob();
  },
};
export const errorMessage = (err) => (err instanceof Error ? err.message : 'Something went wrong');
/** useChat surfaces the raw response body as the error message; unwrap our `{ error: { message } }` shape. */
export function chatErrorMessage(err, fallback = 'Something went wrong. Please retry.') {
  if (!err?.message) return fallback;
  try {
    const parsed = JSON.parse(err.message);
    return parsed?.error?.message ?? fallback;
  } catch {
    return err.message;
  }
}
