import { API_BASE_URL } from './apiConfig';
import { authService } from './auth.service';

/**
 * The admin app's single HTTP client for the EduPye backend.
 *  - Prefixes the API base URL and sends the admin session token.
 *  - When the server rejects the session (401), the local session is cleared and
 *    SESSION_EXPIRED_EVENT is dispatched so the app returns to the sign-in page.
 *  - Errors are never hidden: callers get the real HTTP status and server message.
 */
export const SESSION_EXPIRED_EVENT = 'edupye-admin:session-expired';

export class ApiError extends Error {
  status: number;
  data: unknown;
  constructor(message: string, status: number, data?: unknown) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.data = data;
  }
}

/** Drop-in replacement for fetch() against the EduPye API (path such as "/api/users"). */
export async function apiFetch(path: string, init: RequestInit = {}): Promise<Response> {
  const headers = new Headers(init.headers || {});
  const token = authService.getToken();
  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`);
  }
  const isFormData = typeof FormData !== 'undefined' && init.body instanceof FormData;
  if (isFormData) {
    // The browser sets the multipart boundary itself.
    headers.delete('Content-Type');
  } else if (init.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const url = /^https?:\/\//i.test(path) ? path : `${API_BASE_URL}${path}`;
  const res = await fetch(url, { ...init, headers });

  if (res.status === 401 && token) {
    authService.clearSession();
    window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT));
  }
  return res;
}

/**
 * JSON request: resolves with the parsed body, or throws ApiError carrying the
 * server's message when the response is not OK or reports success: false.
 */
export async function apiRequest<T = any>(path: string, init: RequestInit = {}): Promise<T> {
  const res = await apiFetch(path, init);
  let data: any = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }
  if (!res.ok || (data && data.success === false)) {
    throw new ApiError(data?.message || `Request failed (HTTP ${res.status}).`, res.status, data);
  }
  return data as T;
}
