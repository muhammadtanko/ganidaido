/** Where the auth token lives in the browser. Shared by the mock and HTTP backends. */
const KEY = 'gdi-session-token';

export function getToken(): string | null {
  try { return localStorage.getItem(KEY); } catch { return null; }
}

export function setToken(token: string) {
  try { localStorage.setItem(KEY, token); } catch { /* storage unavailable */ }
}

export function clearToken() {
  try { localStorage.removeItem(KEY); } catch { /* storage unavailable */ }
}
