/*
 * Purpose: Provide reusable dialogs UI for the browser app.
 * Called by: App route modules and shared page components.
 * Security: Treat API data as untrusted. Use safe DOM APIs and validate user-controlled URLs.
 */
import { call } from "../api.js";
import { config } from "../config.js";
import { showError } from "../errors.js";

// Confirm dialog.
export function confirmDialog(message) {
  return window.confirm(message);
}

// What this browser remembers about one account's consent, so the server is not asked on every page:
// "ok:<version>" once the server holds the record, "local:<version>" while it still has to be sent.
function consentKey(userId) {
  return `skilltube.consent.${userId}`;
}
// Read the remembered consent state (storage can be blocked, so never throw).
function readConsent(userId) {
  try {
    return localStorage.getItem(consentKey(userId));
  } catch {
    return null;
  }
}
// Remember the consent state for this account in this browser.
function writeConsent(userId, value) {
  try {
    localStorage.setItem(consentKey(userId), value);
  } catch {
    /* Without storage the person is simply asked again next time. */
  }
}
// Record the acceptance on the server. A missing function or a network problem never blocks the person:
// the choice is kept in this browser and sent again on a later visit.
async function recordConsent(userId, version) {
  try {
    await call("accept_terms", { p_version: version });
    writeConsent(userId, `ok:${version}`);
    return true;
  } catch {
    writeConsent(userId, `local:${version}`);
    return false;
  }
}

// Require 18+ confirmation and acceptance of the current Terms and Privacy Policy before continuing.
// The acceptance (version and time) is recorded on the server, so it does not depend on one browser.
export async function ageGate(app, onAccept, userId = "anonymous") {
  const version = config.termsVersion;
  const remembered = readConsent(userId);
  if (remembered === `ok:${version}`) return true;
  if (remembered === `local:${version}`) {
    recordConsent(userId, version);
    return true;
  }
  try {
    const record = await call("my_consent");
    if (typeof record?.version === "string" && record.version >= version) {
      writeConsent(userId, `ok:${version}`);
      return true;
    }
  } catch {
    /* The consent function may not be installed yet or the network is down: ask the person below. */
  }
  app.replaceChildren();
  const h = document.createElement("h1");
  h.textContent = "Before you continue";
  const label = document.createElement("label");
  label.className = "age-gate-check";
  const check = document.createElement("input");
  check.type = "checkbox";
  check.id = "age-confirm";
  const text = document.createElement("span");
  text.textContent =
    " I am 18 or older and I accept the Terms and Privacy Policy.";
  label.append(check, text);
  const links = document.createElement("p");
  const terms = document.createElement("a");
  terms.href = "/legal/terms/";
  terms.textContent = "Terms";
  const privacy = document.createElement("a");
  privacy.href = "/legal/privacy/";
  privacy.textContent = "Privacy Policy";
  links.append(terms, document.createTextNode(" · "), privacy);
  const button = document.createElement("button");
  button.type = "button";
  button.className = "btn";
  button.textContent = "Continue";
  button.addEventListener(
    "click",
    /* Handle the click event. */
    async () => {
      if (!check.checked) {
        showError(app, "UNDER_AGE");
        return;
      }
      button.disabled = true;
      await recordConsent(userId, version);
      onAccept();
    },
  );
  app.append(h, links, label, button);
  return false;
}
