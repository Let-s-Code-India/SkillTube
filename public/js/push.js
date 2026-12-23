/*
 * Purpose: Turn report notifications (Web Push) on or off for this browser or phone.
 * Called by: the notification prompt, the settings page and the sign-out step.
 * Security: Only the public VAPID key is used here. The subscription is saved through a
 * database function that checks the signed-in person; the text of a push never names a reporter.
 */
import { config } from "./config.js";
import { call } from "./api.js";

// Decode the URL-safe base64 public key into the bytes the browser expects.
function keyBytes(text) {
  const padded = text.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - (text.length % 4)) % 4);
  const raw = atob(padded);
  return Uint8Array.from(raw, (ch) => ch.charCodeAt(0));
}
// Encode an ArrayBuffer as URL-safe base64.
function b64(buffer) {
  let text = "";
  for (const byte of new Uint8Array(buffer)) text += String.fromCharCode(byte);
  return btoa(text).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

// iPhone, iPad (including iPadOS that calls itself a Mac) and iPod.
export function isIOS() {
  const ua = navigator.userAgent || "";
  return /iPad|iPhone|iPod/.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
}
// True when the site was opened from the Home Screen / installed app icon.
export function isStandalone() {
  return window.matchMedia?.("(display-mode: standalone)")?.matches === true || navigator.standalone === true;
}
// Can this browser receive push right now? (On iOS only the installed Home Screen app can.)
export function pushSupported() {
  return "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
}
// The state the UI needs: unsupported | needs-install | blocked | off | on
export async function pushState() {
  if (isIOS() && !isStandalone()) return "needs-install";
  if (!pushSupported()) return "unsupported";
  if (Notification.permission === "denied") return "blocked";
  if (Notification.permission !== "granted") return "off";
  try {
    const reg = await navigator.serviceWorker.getRegistration("/");
    const sub = reg ? await reg.pushManager.getSubscription() : null;
    return sub ? "on" : "off";
  } catch {
    return "off";
  }
}
// Ask permission, subscribe and save the subscription. Must run from a button click.
export async function enablePush() {
  if (!pushSupported()) throw { code: "PUSH_UNSUPPORTED" };
  if (isIOS() && !isStandalone()) throw { code: "PUSH_NEEDS_INSTALL" };
  const permission = await Notification.requestPermission();
  if (permission !== "granted") throw { code: "PUSH_DENIED" };
  await navigator.serviceWorker.register("/sw.js");
  const reg = await navigator.serviceWorker.ready;
  let sub = await reg.pushManager.getSubscription();
  if (!sub) {
    sub = await reg.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: keyBytes(config.vapidPublicKey),
    });
  }
  await call("save_push_subscription", {
    p_endpoint: sub.endpoint,
    p_p256dh: b64(sub.getKey("p256dh")),
    p_auth: b64(sub.getKey("auth")),
  });
}
// Turn off on this device: forget it in the database, then in the browser.
export async function disablePush() {
  try {
    const reg = await navigator.serviceWorker?.getRegistration("/");
    const sub = reg ? await reg.pushManager.getSubscription() : null;
    if (sub) {
      await call("remove_push_subscription", { p_endpoint: sub.endpoint }).catch(() => {});
      await sub.unsubscribe();
    }
  } catch {
    /* Nothing to turn off. */
  }
}
// Ask the notification worker to show a sample (no server involved) so the look can be checked.
export async function previewPush(kind) {
  const reg = await navigator.serviceWorker?.getRegistration("/");
  if (!reg?.active) throw { code: "PUSH_UNSUPPORTED" };
  reg.active.postMessage({ type: "preview", kind: kind === "reporter" ? "reporter" : "developer" });
}
