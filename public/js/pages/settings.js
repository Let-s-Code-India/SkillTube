/*
 * Purpose: Render the settings page and coordinate its UI actions.
 * Called by: public/js/app.js for the settings route.
 * Security: Treat route parameters and backend values as untrusted; backend authorization remains authoritative.
 */
import { call, edge, edgeForm } from "../api.js";
import { signOut } from "../auth.js";
import { showError } from "../errors.js";
import { toast } from "../components/toasts.js";
import { topicSlugs, topicLabels } from "../topics.js";
import { renderAvatar } from "../components/avatar.js";
import { imageSource } from "../components/cards.js";
import { enablePush, disablePush, pushState, previewPush } from "../push.js";

// Create an element with optional text and a CSS class.
function node(tag, text, className = "") {
  const element = document.createElement(tag);
  if (text !== undefined) element.textContent = text;
  if (className) element.className = className;
  return element;
}

// Create a titled settings section for a group of related controls.
function section(title) {
  const element = node("section", undefined, "card settings-section");
  element.append(node("h2", title));
  return element;
}

// The three saved interests are also kept in this browser, so the ticks still show if the
// server copy cannot be read (for example before the my_interests database function is installed).
const interestsKey = (userId) => `skilltube.interests.${userId || "me"}`;
function rememberInterests(userId, topics) {
  try { localStorage.setItem(interestsKey(userId), JSON.stringify(topics)); } catch {}
}
function recallInterests(userId) {
  try {
    const stored = JSON.parse(localStorage.getItem(interestsKey(userId)) || "[]");
    return Array.isArray(stored) ? stored.filter((topic) => topicSlugs.includes(topic)).slice(0, 3) : [];
  } catch {
    return [];
  }
}
// Build a small tick icon from the shared icon sprite.
function tickIcon(className) {
  const icon = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  icon.setAttribute("class", className);
  icon.setAttribute("aria-hidden", "true");
  const use = document.createElementNS("http://www.w3.org/2000/svg", "use");
  use.setAttribute("href", "/icons.svg#check");
  icon.append(use);
  return icon;
}

// Render the settings route into its container.
export async function render(app, context = {}) {
  const userId = context?.state?.session?.user?.id || "";
  // The profile and the saved interests load together; a missing interests function never blocks the page.
  const [profileResult, interestsResult] = await Promise.allSettled([
    call("me_state"),
    call("my_interests"),
  ]);
  if (profileResult.status === "rejected") {
    showError(app, profileResult.reason?.code, profileResult.reason?.arg);
    return;
  }
  let profile = profileResult.value;
  let savedInterests;
  if (interestsResult.status === "fulfilled" && Array.isArray(interestsResult.value)) {
    savedInterests = interestsResult.value.filter((topic) => topicSlugs.includes(topic)).slice(0, 3);
    rememberInterests(userId, savedInterests);
  } else {
    savedInterests = recallInterests(userId);
  }

  // Profile details and self-selected tags.
  const profileSection = section("Profile");
  const profileForm = document.createElement("form");
  const bioLabel = node("label", "Bio (up to 150 characters)");
  const bio = document.createElement("textarea");
  bio.maxLength = 150;
  bio.value = profile?.bio || "";
  bioLabel.append(bio);
  const tagsLabel = node(
    "label",
    "Your profile tags (up to five, comma-separated)",
  );
  const tags = document.createElement("input");
  tags.type = "text";
  tags.value = (profile?.self_tags || []).join(", ");
  tagsLabel.append(tags);
  const saveProfile = node("button", "Save profile", "btn");
  saveProfile.type = "submit";
  const profileError = node("div");
  profileForm.append(bioLabel, tagsLabel, profileError, saveProfile);
  profileForm.addEventListener(
    "submit",
    /* Handle the submit event. */
    async (event) => {
      event.preventDefault();
      if (Array.from(bio.value).length > 150) {
        showError(profileError, "BAD_LENGTH", "150");
        return;
      }
      const selfTags = tags.value
        .split(",")
        .map(
          /* Build a display value for each tag. */
          (tag) => tag.trim(),
        )
        .filter(Boolean);
      if (selfTags.length > 5) {
        showError(profileError, "TOO_MANY_TAGS");
        return;
      }
      saveProfile.disabled = true;
      try {
        await call("update_my_profile", {
          p_name: profile.name || null,
          p_bio: bio.value,
          p_self_tags: selfTags,
          p_zoom: null,
          p_x: null,
          p_y: null,
        });
        toast("Profile saved.");
      } catch (error) {
        showError(profileError, error.code, error.arg);
      } finally {
        saveProfile.disabled = false;
      }
    },
  );
  profileSection.append(profileForm);

  // Private recommendation interests: exactly three topics, with a tick on every chosen one.
  const interestsSection = section("Interests");
  interestsSection.append(
    node(
      "p",
      "Pick exactly three topics. They shape “Recommended for you” on your Home page. Only you can see them.",
    ),
  );
  const interests = document.createElement("fieldset");
  interests.className = "interest-set";
  interests.append(node("legend", "Choose exactly three"));
  const interestGrid = node("div", undefined, "interest-grid");
  const selected = new Set(savedInterests);
  let saved = [...savedInterests];
  let busy = false;
  const chips = new Map();
  const interestStatus = node("p", undefined, "interest-status");
  interestStatus.setAttribute("role", "status");
  const interestError = node("div");
  const saveInterests = node("button", "Save interests", "btn");
  saveInterests.type = "button";
  const clearInterests = node("button", "Clear interests", "btn secondary");
  clearInterests.type = "button";
  const sameAsSaved = () =>
    selected.size === saved.length && saved.every((topic) => selected.has(topic));
  // Repaint the chips, the status line and both buttons from what is chosen and what is saved.
  const paintInterests = () => {
    const clean = selected.size === 3 && sameAsSaved();
    interests.dataset.state = clean ? "saved" : "draft";
    for (const [topic, chip] of chips) {
      const on = selected.has(topic);
      chip.box.checked = on;
      chip.label.classList.toggle("is-selected", on);
    }
    interestStatus.className = clean ? "interest-status is-saved" : "interest-status";
    interestStatus.replaceChildren();
    if (clean) {
      interestStatus.append(tickIcon("interest-status-tick"), document.createTextNode("Saved. Your three topics are stored."));
    } else if (selected.size === 3) {
      interestStatus.textContent = "Not saved yet. Press Save interests.";
    } else {
      interestStatus.textContent = `${selected.size} of 3 chosen.`;
    }
    saveInterests.disabled = busy || selected.size !== 3 || clean;
    clearInterests.disabled = busy || (selected.size === 0 && saved.length === 0);
  };
  for (const topic of topicSlugs) {
    const label = node("label", undefined, "interest-chip");
    const box = document.createElement("input");
    box.type = "checkbox";
    box.value = topic;
    box.addEventListener(
      "change",
      /* Handle the change event. */
      () => {
        interestError.replaceChildren();
        if (box.checked && selected.size >= 3) {
          box.checked = false;
          showError(interestError, "PICK_THREE_TOPICS");
          return;
        }
        if (box.checked) selected.add(topic);
        else selected.delete(topic);
        paintInterests();
      },
    );
    label.append(box, tickIcon("interest-tick"), node("span", topicLabels[topic] || topic));
    chips.set(topic, { label, box });
    interestGrid.append(label);
  }
  interests.append(interestGrid);
  saveInterests.addEventListener(
    "click",
    /* Handle the click event. */
    async () => {
      if (selected.size !== 3) {
        showError(interestError, "PICK_THREE_TOPICS");
        return;
      }
      busy = true;
      paintInterests();
      try {
        await call("set_interests", { p_topics: [...selected] });
        saved = [...selected];
        rememberInterests(userId, saved);
        interestError.replaceChildren();
        toast("Interests saved.");
      } catch (error) {
        showError(interestError, error.code, error.arg);
      } finally {
        busy = false;
        paintInterests();
      }
    },
  );
  clearInterests.addEventListener(
    "click",
    /* Handle the click event. */
    async () => {
      busy = true;
      paintInterests();
      try {
        await call("clear_interests");
        selected.clear();
        saved = [];
        rememberInterests(userId, saved);
        interestError.replaceChildren();
        toast("Interests cleared.");
      } catch (error) {
        showError(interestError, error.code, error.arg);
      } finally {
        busy = false;
        paintInterests();
      }
    },
  );
  const interestActions = node("div", undefined, "settings-actions");
  interestActions.append(saveInterests, clearInterests);
  interestsSection.append(interests, interestStatus, interestError, interestActions);
  paintInterests();

  // Public visibility and profile image controls.
  const privacySection = section("Privacy");
  const hideLabel = node("label", "Hide my channel from public pages", "check-row");
  const hide = document.createElement("input");
  hide.type = "checkbox";
  hide.checked = profile?.hide_public === true;
  hideLabel.prepend(hide);
  const hideError = node("div");
  hide.addEventListener(
    "change",
    /* Handle the change event. */
    async () => {
      hide.disabled = true;
      try {
        await call("set_hide_public", { p_hide: hide.checked });
        toast(
          hide.checked
            ? "Your channel is hidden from public pages."
            : "Your channel is visible on public pages.",
        );
      } catch (error) {
        hide.checked = !hide.checked;
        showError(hideError, error.code, error.arg);
      } finally {
        hide.disabled = false;
      }
    },
  );
  privacySection.append(hideLabel, hideError);

  const imageSection = section("Profile image");
  const help = node(
    "p",
    "Profile image: SVG, or PNG for Blue/Master Tick accounts.",
    "mut",
  );
  const preview = node("span", undefined, "settings-avatar-preview");
  const paintPreview = () =>
    renderAvatar(
      preview,
      profile?.name || profile?.username,
      profile?.logo?.path ? imageSource({ path: profile.logo.path }) : null,
      72,
    );
  paintPreview();
  const imageInput = document.createElement("input");
  imageInput.type = "file";
  imageInput.accept = "image/svg+xml,image/png";
  const upload = node("button", "Upload image", "btn");
  upload.type = "button";
  const imageError = node("div");
  upload.addEventListener(
    "click",
    /* Handle the click event. */
    async () => {
      const file = imageInput.files?.[0];
      if (!file) {
        showError(imageError, "BAD_IMAGE");
        return;
      }
      const rules = profile?.image_rules || {};
      const maxBytes = rules.logo_max_bytes || 3072;
      if (file.size > maxBytes) {
        showError(imageError, "FILE_TOO_BIG", String(maxBytes));
        return;
      }
      if (file.type === "image/png" && !rules.logo_png) {
        showError(imageError, "PNG_NOT_ALLOWED");
        return;
      }
      if (file.type !== "image/png" && file.type !== "image/svg+xml") {
        showError(imageError, "BAD_IMAGE");
        return;
      }
      const form = new FormData();
      form.append("action", "upload");
      form.append("target", "profile");
      form.append("file", file, file.name);
      upload.disabled = true;
      try {
        await edgeForm("save-image", form);
        // Read the saved picture back from the database so the page shows what is really stored.
        profile = await call("me_state");
        paintPreview();
        window.dispatchEvent(new CustomEvent("skilltube:profile-updated"));
        imageInput.value = "";
        imageError.replaceChildren();
        toast("Profile image updated.");
      } catch (error) {
        showError(imageError, error.code, error.arg);
      } finally {
        upload.disabled = false;
      }
    },
  );
  imageSection.append(help, preview, imageInput, upload, imageError);

  // Country setting and invitation shortcut.
  const countrySection = section("Private country");
  const countryLabel = node("label", "Country code");
  const country = document.createElement("input");
  country.type = "text";
  country.maxLength = 2;
  country.value = profile?.country || "";
  countryLabel.append(country);
  const countryError = node("div");
  const countryButton = node("button", "Save country", "btn");
  countryButton.type = "button";
  if (profile?.country_days_left > 0) {
    country.disabled = true;
    countryButton.disabled = true;
    countrySection.append(
      node(
        "p",
        `Country changes are locked for ${profile.country_days_left} days.`,
        "mut",
      ),
    );
  }
  countryButton.addEventListener(
    "click",
    /* Handle the click event. */
    async () => {
      countryButton.disabled = true;
      try {
        await edge("set-country", {
          country: country.value.trim().toUpperCase(),
        });
        toast("Country saved.");
      } catch (error) {
        showError(countryError, error.code, error.arg);
        countryButton.disabled = false;
      }
    },
  );
  countrySection.append(countryLabel, countryButton, countryError);

  const shortcutSection = section("Invite");
  const invite = node("a", "Open invite page", "btn secondary");
  invite.href = "#/invite";
  shortcutSection.append(node("p", "Share your invite code. When a friend joins with it, you both get bonus listing slots.", "mut"), invite);

  // Session and account lifecycle actions.
  const signOutSection = section("Sign out");
  const signOutButton = node("button", "Sign out", "btn secondary");
  signOutButton.type = "button";
  const signOutError = node("div");
  signOutButton.addEventListener(
    "click",
    /* Handle the click event. */
    async () => {
      signOutButton.disabled = true;
      try {
        await signOut();
      } catch (error) {
        showError(signOutError, error.code, error.arg);
        signOutButton.disabled = false;
      }
    },
  );
  signOutSection.append(signOutButton, signOutError);

  const deleteSection = section("Delete my account");
  deleteSection.append(
    node(
      "p",
      "This permanently deletes your account and associated SkillTube profile, listings, comments and community activity. A minimal safety record may be retained as explained in the Privacy Policy.",
    ),
  );
  const confirmationLabel = node("label", "Type DELETE to confirm");
  const confirmation = document.createElement("input");
  confirmation.type = "text";
  confirmation.autocomplete = "off";
  confirmationLabel.append(confirmation);
  const deleteError = node("div");
  const deleteButton = node("button", "Delete account", "btn danger");
  deleteButton.type = "button";
  deleteButton.addEventListener(
    "click",
    /* Handle the click event. */
    async () => {
      if (confirmation.value !== "DELETE") {
        deleteError.textContent =
          "Type DELETE exactly to confirm account deletion.";
        deleteError.className = "error";
        return;
      }
      deleteButton.disabled = true;
      try {
        await call("delete_my_account");
        await signOut();
        location.replace("/");
      } catch (error) {
        showError(deleteError, error.code, error.arg);
        deleteButton.disabled = false;
      }
    },
  );
  deleteSection.append(confirmationLabel, deleteButton, deleteError);

  // Report notifications for this device (the only thing SkillTube ever pushes).
  const notifySection = section("Notifications");
  const notifyText = node("p", "SkillTube sends a phone notification only for reports: once if a report about you is still unanswered after 7 days, and once when someone replies to a report you filed. New listings, updates and announcements only show as dots inside the app.", "mut");
  const notifyStatus = node("p");
  const notifyButton = node("button", "", "btn secondary");
  notifyButton.type = "button";
  const notifyError = node("div");
  // A sample notification, shown by this device only, to check how the real ones will look.
  const previewRow = node("div", undefined, "page-actions");
  previewRow.hidden = true;
  const previewLabel = node("p", "See how a notification looks on this device:", "mut");
  const previewDeveloper = node("button", "Sample: a report needs your reply", "btn secondary");
  const previewReporter = node("button", "Sample: your report got a reply", "btn secondary");
  previewDeveloper.type = "button";
  previewReporter.type = "button";
  for (const [button, kind] of [[previewDeveloper, "developer"], [previewReporter, "reporter"]]) {
    button.addEventListener("click", async () => {
      notifyError.replaceChildren();
      try {
        await previewPush(kind);
        toast("Sample sent. Look in your notifications.");
      } catch (e) {
        showError(notifyError, e.code, e.arg);
      }
    });
  }
  previewRow.append(previewDeveloper, previewReporter);
  notifySection.append(notifyText, notifyStatus, notifyButton, previewLabel, previewRow, notifyError);
  previewLabel.hidden = true;
  // Show the state of this device and the matching button.
  async function paintNotify() {
    const state = await pushState();
    notifyButton.hidden = !["on", "off"].includes(state);
    previewLabel.hidden = previewRow.hidden = state !== "on";
    notifyStatus.textContent = {
      on: "Report notifications are on for this device.",
      off: "Report notifications are off for this device.",
      blocked: "Notifications are blocked in your browser or phone settings. Allow them for SkillTube there, then return here.",
      "needs-install": "On iPhone and iPad: open this site in Safari, tap Share, choose Add to Home Screen, then open SkillTube from your Home Screen and come back to this page.",
      unsupported: "This browser cannot receive notifications. The red dots inside the app still work.",
    }[state];
    notifyButton.textContent = state === "on" ? "Turn off" : "Turn on report notifications";
    notifyButton.dataset.state = state;
  }
  notifyButton.addEventListener("click", async () => {
    notifyButton.disabled = true;
    notifyError.replaceChildren();
    try {
      if (notifyButton.dataset.state === "on") {
        await disablePush();
        toast("Report notifications are off for this device.");
      } else {
        await enablePush();
        toast("Report notifications are on for this device.");
      }
    } catch (e) {
      showError(notifyError, e.code, e.arg);
    } finally {
      notifyButton.disabled = false;
      await paintNotify();
    }
  });
  paintNotify();

  const layout = node("div", undefined, "settings-layout");
  const nav = node("nav", undefined, "settings-subnav");
  nav.setAttribute("aria-label","Settings sections");
  const sections = [
    ["Profile", profileSection],
    ["Interests", interestsSection],
    ["Privacy", privacySection],
    ["Notifications", notifySection],
    ["Profile image", imageSection],
    ["Country", countrySection],
    ["Invite", shortcutSection],
    ["Account", signOutSection],
  ];
  for (const [label, sectionNode] of sections) {
    sectionNode.id = `settings-${label.toLowerCase().replaceAll(" ","-")}`;
    // A real hash link would change the route (#/settings) and rebuild the page, so scroll instead.
    const link = node("button", label, "settings-subnav-link");
    link.type = "button";
    link.addEventListener("click", () => sectionNode.scrollIntoView({ behavior: "smooth", block: "start" }));
    nav.append(link);
  }
  const content = node("div", undefined, "settings-content");
  content.append(profileSection, interestsSection, privacySection, notifySection, imageSection, countrySection, shortcutSection, signOutSection, deleteSection);
  layout.append(nav, content);
  app.append(layout);
}
