/*
 * Purpose: Ask a signed-in person, on a LATER visit, to turn on report notifications.
 * Called by: public/js/app.js after the account is ready.
 * Security: Shows only a local reminder; nothing is saved on the server until the person presses the button.
 */
import { enablePush, isIOS, isStandalone, pushState, pushSupported } from "../push.js";
import { showError } from "../errors.js";
import { toast } from "./toasts.js";

const FIRST = "skilltube.push.first_seen";
const NEXT = "skilltube.push.next_ask";
const NEVER = "skilltube.push.never";
const DAY = 24 * 60 * 60 * 1000;
let asked = false;

// Read or write one local value without ever throwing (private windows can block storage).
function store(key, value) {
  try {
    if (value === undefined) return localStorage.getItem(key);
    localStorage.setItem(key, value);
  } catch {
    return null;
  }
  return null;
}
function line(text) {
  const p = document.createElement("p");
  p.textContent = text;
  return p;
}

// Called on every page load. It shows the box at most once per page load and only on a later day.
export async function maybeAskForPush() {
  if (asked) return;
  asked = true;
  if (store(NEVER) === "1") return;
  const now = Date.now();
  const first = Number(store(FIRST));
  if (!first) {
    store(FIRST, String(now));
    return; // first visit: say nothing
  }
  if (now - first < DAY) return;
  if (now < Number(store(NEXT) || 0)) return;
  const state = await pushState();
  if (state === "on" || state === "blocked") return;
  if (state === "unsupported" && !isIOS()) return;
  openPrompt(state);
}

// Open the dialog. state is "off" or "needs-install" (iOS before adding to the Home Screen).
function openPrompt(state) {
  const dialog = document.createElement("dialog");
  dialog.className = "report-dialog push-prompt";
  const form = document.createElement("form");
  form.method = "dialog";
  const heading = document.createElement("h2");
  heading.textContent = "Turn on report notifications";
  form.append(heading, line("SkillTube sends a phone notification only for reports: when a report about you needs your reply, or when someone replied to a report you filed. Nothing else."));
  const error = document.createElement("div");
  const actions = document.createElement("div");
  actions.className = "dialog-actions";
  const later = document.createElement("button");
  later.type = "button";
  later.className = "btn secondary";
  later.textContent = "Not now";
  const never = document.createElement("button");
  never.type = "button";
  never.className = "btn secondary";
  never.textContent = "Never ask again";
  actions.append(later, never);

  if (state === "needs-install" || (isIOS() && !isStandalone())) {
    form.append(
      line("On iPhone and iPad, notifications work only from the Home Screen app. Do this once:"),
      line("1. Open this site in Safari. 2. Tap the Share button. 3. Choose Add to Home Screen. 4. Open SkillTube from your Home Screen and sign in. 5. Open Settings and press Turn on report notifications."),
    );
  } else if (pushSupported()) {
    const turnOn = document.createElement("button");
    turnOn.type = "submit";
    turnOn.className = "btn";
    turnOn.textContent = "Turn on";
    actions.prepend(turnOn);
    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      turnOn.disabled = true;
      try {
        await enablePush();
        dialog.close();
        toast("Report notifications are on for this device.");
      } catch (e) {
        showError(error, e.code, e.arg);
      } finally {
        turnOn.disabled = false;
      }
    });
  } else {
    return;
  }
  form.append(error, actions);
  dialog.append(form);
  document.body.append(dialog);
  const close = () => dialog.close();
  later.addEventListener("click", () => {
    store(NEXT, String(Date.now() + 14 * DAY));
    close();
  });
  never.addEventListener("click", () => {
    store(NEVER, "1");
    close();
  });
  dialog.addEventListener("cancel", () => store(NEXT, String(Date.now() + 14 * DAY)));
  dialog.addEventListener("close", () => dialog.remove(), { once: true });
  dialog.showModal();
}
