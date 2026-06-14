/**
 * Access-token persistence for the MVP.
 *
 * The token is kept in localStorage so a session survives reloads, mirrored in
 * an in-memory cache so the API client can read it synchronously. Every access
 * is guarded for SSR — `window` is never touched on the server, and reads/writes
 * are wrapped in try/catch (private mode, storage disabled, etc.).
 *
 * SECURITY NOTE: localStorage is readable by any script on the page, so it is
 * vulnerable to XSS. This is acceptable for the MVP; a production build should
 * move to httpOnly cookies (and likely short-lived access + refresh tokens).
 */
const TOKEN_KEY = "quad.accessToken";

let memoryToken: string | null = null;
let hydrated = false;

function isBrowser(): boolean {
  return typeof window !== "undefined";
}

export function getToken(): string | null {
  if (!isBrowser()) {
    return null;
  }
  if (!hydrated) {
    try {
      memoryToken = window.localStorage.getItem(TOKEN_KEY);
    } catch {
      memoryToken = null;
    }
    hydrated = true;
  }
  return memoryToken;
}

export function setToken(token: string): void {
  memoryToken = token;
  hydrated = true;
  if (!isBrowser()) {
    return;
  }
  try {
    window.localStorage.setItem(TOKEN_KEY, token);
  } catch {
    /* storage unavailable — keep the in-memory copy for this session */
  }
}

export function clearToken(): void {
  memoryToken = null;
  hydrated = true;
  if (!isBrowser()) {
    return;
  }
  try {
    window.localStorage.removeItem(TOKEN_KEY);
  } catch {
    /* ignore */
  }
}
