/**
 * Sign-in state (front-end mock until real auth is wired in). The login page sets it; Sign out clears it.
 */
export const SIGNED_IN_KEY = 'psc.signed-in.v1';

export function markSignedIn(): void {
  try { localStorage.setItem(SIGNED_IN_KEY, new Date().toISOString()); } catch { /* storage unavailable */ }
}

export function clearSignedIn(): void {
  try { localStorage.removeItem(SIGNED_IN_KEY); } catch { /* storage unavailable */ }
}
