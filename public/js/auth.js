/*
 * Purpose: Manage GitHub sign-in, session access, and account readiness.
 * Called by: the app entry point and related browser modules.
 * Security: Treat route parameters and backend data as untrusted; server-side authorization remains authoritative.
 */
import { edge } from "./api.js";
import {
  getAuthSession,
  authStateChanged,
  signInWithGithub,
  signOutFromAuth,
} from "./api.js";

// Return session.
export async function getSession() {
  return getAuthSession();
}
// A place inside the app that is safe to come back to: "#/" plus a short route, no scripts or other sites.
const SAFE_RETURN = /^#\/[A-Za-z][A-Za-z0-9/_.:,=&%?-]{0,240}$/;
// Redirect to GitHub through the configured Supabase OAuth client.
// returnTo (for example "#/publish") is where the app brings the person back after GitHub.
// Without it, the page the person is on now is used, so a link from a notification is not lost.
export function signIn(returnTo = location.hash) {
  try {
    if (typeof returnTo === "string" && SAFE_RETURN.test(returnTo)) {
      sessionStorage.setItem("skilltube.return_to", returnTo);
    }
  } catch {}
  return signInWithGithub();
}
// Read and forget the place the person asked to return to after signing in.
export function takeReturnTo() {
  try {
    const value = sessionStorage.getItem("skilltube.return_to");
    sessionStorage.removeItem("skilltube.return_to");
    return typeof value === "string" && SAFE_RETURN.test(value) ? value : null;
  } catch {
    return null;
  }
}
// End the current Supabase session.
export async function signOut() {
  sessionStorage.removeItem("skilltube.github_token");
  // Stop report notifications on this device before the session ends (best effort).
  try {
    const { disablePush } = await import("./push.js");
    await disablePush();
  } catch {
    /* Signing out must never fail because of notifications. */
  }
  return signOutFromAuth();
}
// Subscribe to authentication changes and notify the app.
export function onAuthChange(callback) {
  return authStateChanged(callback);
}
// Return github token.
export function getGithubToken() {
  return sessionStorage.getItem("skilltube.github_token");
}
// Check whether the signed-in user completed required profile setup.
// Returns { ok: true } or { ok: false, code, arg } so the caller shows ONE friendly message.
export async function gateSession(session) {
  if (!session) return { ok: false, code: "LOGIN_REQUIRED" };
  const token = session.provider_token;
  if (token) sessionStorage.setItem("skilltube.github_token", token);
  try {
    return await edge("account-gate", token ? { github_token: token } : {});
  } catch (error) {
    const reason = error?.raw?.reason;
    if (reason === "too_young") {
      const left = Number(error.raw.needed) - Number(error.raw.days_old);
      return {
        ok: false,
        code: "ACCOUNT_TOO_YOUNG",
        arg: Number.isFinite(left) && left > 0 ? String(left) : null,
      };
    }
    if (reason === "blocked") return { ok: false, code: "ACCOUNT_BLOCKED" };
    // A network or browser-level failure has no backend code.
    return { ok: false, code: error?.code || "NETWORK_ERROR", arg: error?.arg || null };
  }
}