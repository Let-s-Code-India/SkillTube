/*
 * Purpose: Render the publish wizard page and coordinate its UI actions.
 * Called by: public/js/app.js for the publish wizard route.
 * Security: Treat route parameters and backend values as untrusted; backend authorization remains authoritative.
 */
import { call, edge, edgeForm } from "../api.js";
import { getGithubToken, signIn } from "../auth.js";
import { showError } from "../errors.js";
import { toast } from "../components/toasts.js";
import { topicSlugs, topicLabels, tagTree } from "../topics.js";

// Listing categories and description templates shown in the first wizard step.
const listingTypes = {
  "AI skill": "AI skill",
  "MCP server": "MCP server",
  Dataset: "Dataset",
  Database: "Database",
  "Prompt pack": "Prompt pack",
  Agent: "Agent",
  "AI tool": "AI tool",
  Guide: "Guide",
};
const templates = {
  "AI skill":
    "What it is:\nHow to install/use:\nRequirements:\nLicence:\nExample:\nLimits:",
  "MCP server":
    "What it is:\nTransport:\nTools exposed:\nConfig snippet:\nRequirements:\nLicence:\nExample:\nLimits:",
  Dataset:
    "What it is:\nSize:\nFormat:\nSource:\nLicence:\nUpdate policy:\nExample:\nLimits:",
  Database:
    "What it is:\nSize and format:\nSource:\nLicence:\nHow to query/use:\nUpdate policy:\nExample:\nLimits:",
  "Prompt pack":
    "What it is:\nHow to use:\nRequirements:\nLicence:\nExample prompts:\nLimits:",
  Agent:
    "What it is:\nHow to run:\nRequirements:\nTools or permissions:\nLicence:\nExample:\nLimits:",
  "AI tool":
    "What it is:\nHow to install/use:\nRequirements:\nLicence:\nExample:\nLimits:",
  Guide: "What it teaches:\nRequirements:\nSteps:\nLicence:\nExample:\nLimits:",
};
// Create a labeled text input or textarea.
function field(labelText, type = "text") {
  const wrap = document.createElement("label");
  wrap.className = "field";
  const span = document.createElement("span");
  span.textContent = labelText;
  const input = document.createElement(
    type === "textarea" ? "textarea" : "input",
  );
  if (type === "text") input.type = "text";
  wrap.append(span, input);
  return { wrap, input };
}

// GitHub gives the site a short-lived permission only at sign-in. Without it a listing cannot
// be checked as yours, so ask for it up front instead of failing at the very last step.
function renderReconnect(app, expired = false) {
  app.replaceChildren();
  const box = document.createElement("section");
  box.className = "card";
  const heading = document.createElement("h2");
  heading.textContent = "Reconnect GitHub to publish";
  const why = document.createElement("p");
  why.textContent = expired
    ? "GitHub's permission for this session has ended, so we cannot confirm that the repository is yours."
    : "To confirm that the repository is yours, SkillTube needs a fresh permission from GitHub. GitHub gives it only when you sign in, and it ends when you close this tab or stay away for long.";
  const saved = document.createElement("p");
  saved.className = "mut";
  saved.textContent = "Your filled-in answers are kept. You come back to this page after signing in.";
  const status = document.createElement("div");
  const button = document.createElement("button");
  button.type = "button";
  button.className = "btn";
  button.textContent = "Reconnect GitHub";
  button.addEventListener("click", async () => {
    button.disabled = true;
    try {
      await signIn("#/publish");
    } catch (error) {
      button.disabled = false;
      showError(status, error.code, error.arg);
    }
  });
  const hint = document.createElement("p");
  hint.className = "mut";
  hint.textContent = "If nothing changes, use Sign out in the profile menu and sign in again.";
  box.append(heading, why, saved, button, status, hint);
  app.append(box);
}

// Render the publish route into its container.
export async function render(app) {
  const profile = await call("me_state");
  if (!getGithubToken()) {
    renderReconnect(app);
    return;
  }
  if (profile?.country_days_left === undefined || profile.country == null) {
    const p = document.createElement("p");
    p.textContent = "Choose your country in Settings before publishing.";
    app.append(p);
  }
  // Keep the wizard choices in memory until the final submission.
  let step = 0;
  let type = "AI skill";
  let topicChoices = [];
  let levelTwo = [];
  let levelThree = [];
  const values = {
    repo: "",
    name: "",
    short: "",
    long: "",
    t1: [],
    t2: [],
    t3: [],
  };
  // A half-filled form survives a reload or an accidental route change (kept only in this tab).
  const draftKey = "skilltube.publish.draft";
  let finished = false;
  function saveDraft() {
    if (finished) return;
    try {
      sessionStorage.setItem(draftKey, JSON.stringify({ step, type, topicChoices, levelTwo, levelThree, values }));
    } catch {}
  }
  function clearDraft() {
    try { sessionStorage.removeItem(draftKey); } catch {}
  }
  let startStep = 0;
  try {
    const draft = JSON.parse(sessionStorage.getItem(draftKey) || "null");
    if (draft && typeof draft === "object" && Object.hasOwn(listingTypes, draft.type)) {
      type = draft.type;
      topicChoices = Array.isArray(draft.topicChoices) ? draft.topicChoices : [];
      levelTwo = Array.isArray(draft.levelTwo) ? draft.levelTwo : [];
      levelThree = Array.isArray(draft.levelThree) ? draft.levelThree : [];
      for (const key of ["repo", "name", "short", "long"]) if (typeof draft.values?.[key] === "string") values[key] = draft.values[key];
      for (const key of ["t1", "t2", "t3"]) if (Array.isArray(draft.values?.[key])) values[key] = draft.values[key];
      startStep = Number.isInteger(draft.step) && draft.step >= 0 && draft.step <= 4 ? draft.step : 0;
    }
  } catch {}
  const host = document.createElement("section");
  host.className = "publish-wizard";
  host.addEventListener("input", () => setTimeout(saveDraft, 0));
  host.addEventListener("change", () => setTimeout(saveDraft, 0));
  host.addEventListener("click", () => setTimeout(saveDraft, 0));
  app.append(host);

  // Render the active step and its matching form.
  function setStep(next) {
    step = next;
    saveDraft();
    host.replaceChildren();
    const heading = document.createElement("h2");
    const stepName = ["Choose the listing type","Repository and description","Main topics","Level-2 tags","Level-3 tags"][step];
    heading.textContent = `Step ${step + 1} of 5${stepName ? `: ${stepName}` : ""}`;
    host.append(heading);
    if (step === 0) renderType();
    if (step === 1) renderRepoAndText();
    if (step === 2) renderTagStep(1);
    if (step === 3) renderTagStep(2);
    if (step === 4) renderTagStep(3);
  }

  // Let the author choose a listing category before entering its details.
  function renderType() {
    const choices = document.createElement("fieldset");
    const legend = document.createElement("legend");
    legend.textContent = "What are you listing?";
    choices.append(legend);
    Object.keys(listingTypes).forEach(
      /* Process each label in the collection. */
      (label) => {
        const wrap = document.createElement("label");
        wrap.className = "chip";
        const radio = document.createElement("input");
        radio.type = "radio";
        radio.name = "listing-type";
        radio.value = label;
        radio.checked = label === type;
        radio.addEventListener(
          "change",
          /* Handle the change event. */
          () => {
            type = label;
            if (!values.long) values.long = templates[label];
          },
        );
        wrap.append(radio, document.createTextNode(label));
        choices.append(wrap);
      },
    );
    const next = document.createElement("button");
    next.type = "button";
    next.className = "btn";
    next.textContent = "Continue";
    next.addEventListener(
      "click",
      /* Handle the click event. */
      () => {
        if (!values.long) values.long = templates[type];
        setStep(1);
      },
    );
    host.append(choices, next);
  }

  // Collect the public repository and listing descriptions.
  function renderRepoAndText() {
    const repo = field("Public GitHub repository URL");
    repo.input.value = values.repo;
    const name = field("Name (2-15 characters)");
    name.input.value = values.name;
    name.input.maxLength = 15;
    const short = field("Short description (10-150 characters)");
    short.input.value = values.short;
    short.input.maxLength = 150;
    const long = field("Long description (30-1500 characters)", "textarea");
    long.input.value = values.long;
    long.input.maxLength = 1500;
    host.append(repo.wrap, name.wrap, short.wrap, long.wrap);
    // Keep what is typed so a re-render or reload never loses it.
    repo.input.addEventListener("input", () => { values.repo = repo.input.value; });
    name.input.addEventListener("input", () => { values.name = name.input.value; });
    short.input.addEventListener("input", () => { values.short = short.input.value; });
    long.input.addEventListener("input", () => { values.long = long.input.value; });
    const next = document.createElement("button");
    next.type = "button";
    next.className = "btn";
    next.textContent = "Continue";
    next.addEventListener(
      "click",
      /* Handle the click event. */
      () => {
        values.repo = repo.input.value.trim();
        values.name = name.input.value.trim();
        values.short = short.input.value.trim();
        values.long = long.input.value.trim();
        setStep(2);
      },
    );
    host.append(next);
  }

  // ---------------------------------------------------------------------
  // Tag steps: 3 main topics -> 9 level-2 tags -> 27 level-3 tags.
  // Every main topic brings 3 suggested level-2 tags, every level-2 tag brings
  // 3 suggested level-3 tags (15 / 45 / 135 in all). On every level the author
  // may also type an own tag of up to 10 characters.
  // ---------------------------------------------------------------------
  const CUSTOM_MAX = 10;
  const CUSTOM_RE = /^[a-z0-9][a-z0-9 +#.-]{0,9}$/;
  const levelRule = {
    1: { need: 3, key: "t1", name: "main topics" },
    2: { need: 9, key: "t2", name: "level-2 tags" },
    3: { need: 27, key: "t3", name: "level-3 tags" },
  };
  let treePromise;
  // The suggestion tree comes from the database; the built-in copy is the fallback.
  function loadTree() {
    if (!treePromise) {
      treePromise = call("tag_tree")
        .then((rows) =>
          Array.isArray(rows) &&
          rows.some((r) => r.level === 1) &&
          rows.some((r) => r.level === 2) &&
          rows.some((r) => r.level === 3)
            ? rows
            : null,
        )
        .catch(() => null)
        .then((rows) => rows || builtInTree());
    }
    return treePromise;
  }
  function builtInTree() {
    return [
      ...topicSlugs.map((slug) => ({ level: 1, slug, label: topicLabels[slug] || slug, parent: null })),
      ...tagTree.l2.map(([slug, label, parent]) => ({ level: 2, slug, label, parent })),
      ...tagTree.l3.map(([slug, label, parent]) => ({ level: 3, slug, label, parent })),
    ];
  }
  // After these results the listing may exist, so the person is pointed to My listings.
  const checkListings = new Set(["REPO_ALREADY_LISTED", "REPO_LISTED_DELETED", "PUBLISH_UNCERTAIN", "REQUEST_TIMEOUT", "NETWORK_ERROR"]);
  // Show an error without wiping the wizard, and bring it into view (the Publish button is far below the top).
  function fail(code, arg) {
    let box = host.querySelector("[data-publish-error]");
    if (!box) {
      box = document.createElement("p");
      box.dataset.publishError = "1";
      box.setAttribute("role", "alert");
      host.prepend(box);
    }
    showError(box, code, arg);
    host.querySelector("[data-publish-link]")?.remove();
    if (checkListings.has(code)) {
      const link = document.createElement("a");
      link.className = "btn secondary";
      link.href = "#/my-skills";
      link.dataset.publishLink = "1";
      link.textContent = "Open My listings";
      box.after(link);
    }
    box.scrollIntoView?.({ block: "center" });
  }
  // A visible "working" line next to the Publish button, so a slow answer never looks like nothing happened.
  function showProgress(text) {
    host.querySelector("[data-publish-status]")?.remove();
    const wrap = document.createElement("div");
    wrap.dataset.publishStatus = "1";
    wrap.setAttribute("role", "status");
    const label = document.createElement("p");
    label.textContent = text;
    const bar = document.createElement("progress");
    bar.setAttribute("aria-label", "Publishing");
    wrap.append(label, bar);
    host.append(wrap);
    wrap.scrollIntoView?.({ block: "nearest" });
  }
  function note(text) {
    const p = document.createElement("p");
    p.className = "mut";
    p.textContent = text;
    return p;
  }
  function button(text, onClick) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "btn";
    b.textContent = text;
    b.addEventListener("click", onClick);
    return b;
  }

  // One step for level 1, 2 or 3: suggestions grouped by parent plus own tags.
  async function renderTagStep(level) {
    const rule = levelRule[level];
    const rows = await loadTree();
    const selected = values[rule.key];
    const parents = level === 1 ? null : values[levelRule[level - 1].key];
    const labelOf = new Map(rows.map((r) => [r.slug, r.label || r.slug]));
    const presets = rows.filter((r) => r.level === level);
    const presetSet = new Set(presets.map((r) => r.slug));
    const pool = presets.filter((r) => !parents || parents.includes(r.parent));
    const poolSet = new Set(pool.map((r) => r.slug));
    // A parent that was un-chosen on an earlier step takes its suggestions with it.
    for (let i = selected.length - 1; i >= 0; i--) {
      if (presetSet.has(selected[i]) && !poolSet.has(selected[i])) selected.splice(i, 1);
    }

    const intro =
      level === 1
        ? `Pick ${rule.need} main topics, or type your own.`
        : `Pick ${rule.need} ${rule.name}. Each ${level === 2 ? "main topic" : "level-2 tag"} you chose brings 3 suggestions. You can also type your own.`;
    const msg = document.createElement("p");
    msg.setAttribute("role", "alert");
    const counter = document.createElement("p");
    counter.className = "mut";
    const groups = document.createElement("div");

    function setMsg(text) {
      msg.textContent = text;
      msg.className = text ? "error" : "";
    }
    function chip(slug, label) {
      const wrap = document.createElement("label");
      wrap.className = "chip";
      const input = document.createElement("input");
      input.type = "checkbox";
      input.value = slug;
      input.checked = selected.includes(slug);
      input.addEventListener("change", () => {
        setMsg("");
        if (input.checked) {
          if (selected.length >= rule.need) {
            input.checked = false;
            setMsg(`You can choose only ${rule.need}. Untick one first.`);
            return;
          }
          selected.push(slug);
        } else {
          selected.splice(selected.indexOf(slug), 1);
          if (!poolSet.has(slug)) draw(); // an own tag disappears when unticked
        }
        updateCounter();
      });
      wrap.append(input, document.createTextNode(label));
      return wrap;
    }
    function groupBox(title) {
      const fs = document.createElement("fieldset");
      const lg = document.createElement("legend");
      lg.textContent = title;
      fs.append(lg);
      return fs;
    }
    function updateCounter() {
      counter.textContent = `Chosen ${selected.length} of ${rule.need}`;
    }
    function draw() {
      groups.replaceChildren();
      if (level === 1) {
        const fs = groupBox(`Main topics (choose ${rule.need})`);
        pool.forEach((r) => fs.append(chip(r.slug, r.label || r.slug)));
        groups.append(fs);
      } else {
        parents.forEach((parent) => {
          const items = pool.filter((r) => r.parent === parent);
          if (!items.length) return;
          const fs = groupBox(`Under ${labelOf.get(parent) || parent}`);
          items.forEach((r) => fs.append(chip(r.slug, r.label || r.slug)));
          groups.append(fs);
        });
      }
      const own = selected.filter((s) => !poolSet.has(s));
      if (own.length) {
        const fs = groupBox("Your own tags");
        own.forEach((s) => fs.append(chip(s, s)));
        groups.append(fs);
      }
      updateCounter();
    }

    // Own tag: lower-case letters, numbers, space + # . - and at most 10 characters.
    const own = field(`Your own tag (up to ${CUSTOM_MAX} characters)`);
    own.input.maxLength = CUSTOM_MAX;
    function addOwn() {
      const slug = own.input.value.toLowerCase().replace(/\s+/g, " ").trim();
      if (!CUSTOM_RE.test(slug) || slug.includes("http") || slug.includes("www.")) {
        setMsg(`An own tag may use a-z, 0-9, space + # . - and up to ${CUSTOM_MAX} characters.`);
        return;
      }
      if (selected.includes(slug)) {
        setMsg("You already chose this tag.");
        return;
      }
      if (selected.length >= rule.need) {
        setMsg(`You already have ${rule.need}. Untick one to add a new one.`);
        return;
      }
      setMsg("");
      selected.push(slug);
      own.input.value = "";
      draw();
      saveDraft();
    }
    own.input.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        addOwn();
      }
    });
    const addBtn = button("Add my tag", addOwn);

    const nav = document.createElement("div");
    nav.className = "chips";
    nav.append(
      button("Back", () => setStep(step - 1)),
      button(level === 3 ? "Publish" : "Continue", () => {
        if (selected.length !== rule.need) {
          setMsg(`Choose exactly ${rule.need} ${rule.name}. You have ${selected.length}.`);
          return;
        }
        if (level < 3) setStep(step + 1);
        else publish();
      }),
    );
    const extra = [];
    if (level > 1) {
      extra.push(
        button("Pick all suggested", () => {
          setMsg("");
          pool.forEach((r) => {
            if (selected.length < rule.need && !selected.includes(r.slug)) selected.push(r.slug);
          });
          draw();
          saveDraft();
        }),
      );
    }
    const actions = document.createElement("div");
    actions.className = "chips";
    actions.style.cssText = "display:flex;flex-wrap:wrap;gap:12px;margin:12px 0 16px;";
    actions.append(addBtn, ...extra);
    nav.style.cssText = "display:flex;flex-wrap:wrap;gap:12px;margin-top:16px;";
    host.append(note(intro), counter, groups, own.wrap, actions, msg, nav);
    draw();
  }

  // Compare text the way a person would: trimmed, single spaces, no capitals.
  function plain(text) {
    return String(text || "").trim().replace(/\s+/g, " ").toLowerCase();
  }
  // Find the author's own listing that matches what was typed (name and short description).
  // `skip` holds listings that existed before this attempt, so only one created by it can match.
  async function findOwnListing(skip, deleted = false) {
    let rows;
    try {
      rows = await call("my_skills");
    } catch {
      return null;
    }
    if (!Array.isArray(rows)) return null;
    const hits = rows.filter(
      (row) =>
        Boolean(row.deleted_at) === deleted &&
        !skip.has(row.id) &&
        plain(row.name) === plain(values.name) &&
        plain(row.short_desc) === plain(values.short),
    );
    hits.sort((a, b) => String(b.created_at || "").localeCompare(String(a.created_at || "")));
    return hits[0] || null;
  }
  // A slow server can finish just after the connection was lost, so look twice before giving up.
  async function waitForListing(skip) {
    for (const pause of [1500, 4000]) {
      await new Promise((resolve) => setTimeout(resolve, pause));
      const found = await findOwnListing(skip);
      if (found) return found;
    }
    return null;
  }
  let publishing = false;
  // Leave the wizard: the listing exists, so offer the optional logo (or go on when it already has one).
  function listingExists(skillId, existing, alreadyThere) {
    publishing = false;
    finished = true;
    clearDraft();
    toast(alreadyThere ? "This listing is already published." : "Listing published.");
    if (alreadyThere && existing?.image?.path) {
      // Only move on when the person is still on this page (they may have gone elsewhere while waiting).
      if (location.hash.startsWith("#/publish")) location.hash = "#/my-skills";
      return;
    }
    renderLogoStep(skillId);
  }
  // Show why publishing stopped and let the person try again.
  function stopPublishing(code, arg) {
    publishing = false;
    host.querySelector("[data-publish-status]")?.remove();
    host.querySelectorAll("button").forEach((b) => { b.disabled = false; });
    fail(code, arg);
  }

  // Validate the completed listing and submit it to the backend.
  async function publish() {
    if (publishing) return;
    if (values.t3.length !== 27) {
      fail("TAGS_COUNT");
      return;
    }
    const token = getGithubToken();
    if (!token) {
      fail("GITHUB_TOKEN_MISSING");
      return;
    }
    publishing = true;
    host.querySelector("[data-publish-error]")?.remove();
    host.querySelector("[data-publish-link]")?.remove();
    host.querySelectorAll("button").forEach((b) => { b.disabled = true; });
    showProgress("Publishing. SkillTube is checking your repository on GitHub. Please keep this page open.");
    // The listings that exist now: a new one afterwards came from this attempt, even if the answer is lost.
    const before = new Set();
    try {
      for (const row of (await call("my_skills")) || []) before.add(row.id);
    } catch {}
    let skillId = null;
    let error = null;
    try {
      const result = await edge(
        "add-skill",
        {
          repo_url: values.repo,
          name: values.name,
          short_desc: values.short,
          long_desc: values.long,
          tags: { t1: values.t1, t2: values.t2, t3: values.t3 },
          github_token: token,
        },
        { timeoutMs: 90000 },
      );
      skillId = result.skill_id;
    } catch (caught) {
      error = caught;
    }
    if (skillId) {
      listingExists(skillId, null, false);
      return;
    }
    const code = error?.code;
    if (code === "GITHUB_TOKEN_MISSING") {
      // The permission ended while the wizard was open: keep the answers, ask to reconnect.
      try { sessionStorage.removeItem("skilltube.github_token"); } catch {}
      saveDraft();
      publishing = false;
      renderReconnect(app, true);
      return;
    }
    if (code === "REPO_ALREADY_LISTED") {
      // Usually our own first press: the listing exists but its answer never reached the page.
      const mine = await findOwnListing(new Set());
      if (mine) {
        listingExists(mine.id, mine, true);
        return;
      }
      stopPublishing((await findOwnListing(new Set(), true)) ? "REPO_LISTED_DELETED" : "REPO_ALREADY_LISTED");
      return;
    }
    if (!code || code === "SERVER_ERROR" || code === "NETWORK_ERROR" || code === "REQUEST_TIMEOUT") {
      // The answer is unclear: the listing may have been created anyway. Check before calling it a failure.
      const created = await waitForListing(before);
      if (created) {
        listingExists(created.id, created, false);
        return;
      }
      stopPublishing(code === "NETWORK_ERROR" || code === "REQUEST_TIMEOUT" ? code : "PUBLISH_UNCERTAIN");
      return;
    }
    stopPublishing(code, error.arg);
  }

  // After publishing: optional SVG logo (the listing must exist before it can have an image).
  function renderLogoStep(skillId) {
    const go = () => { location.hash = "#/my-skills"; };
    const rules = profile?.image_rules || {};
    const maxBytes = rules.skill_max_bytes || 3072;
    const pngOk = Boolean(rules.skill_png);
    host.replaceChildren();
    host.scrollIntoView?.({ block: "start" });
    const heading = document.createElement("h2");
    heading.textContent = "Published. Add a logo (optional)";
    const input = document.createElement("input");
    input.type = "file";
    input.accept = pngOk ? "image/svg+xml,image/png" : "image/svg+xml";
    const preview = document.createElement("img");
    preview.alt = "Logo preview";
    preview.width = 96;
    preview.height = 96;
    preview.hidden = true;
    let previewUrl = "";
    input.addEventListener("change", () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      const file = input.files?.[0];
      previewUrl = file ? URL.createObjectURL(file) : "";
      preview.hidden = !file;
      if (file) preview.src = previewUrl;
    });
    const upload = button("Upload logo", async () => {
      const file = input.files?.[0];
      if (!file) return fail("BAD_IMAGE");
      if (file.type !== "image/svg+xml" && !(pngOk && file.type === "image/png")) {
        return fail(file.type === "image/png" ? "PNG_NOT_ALLOWED" : "BAD_IMAGE");
      }
      if (file.size > maxBytes) return fail("FILE_TOO_BIG", String(maxBytes));
      const form = new FormData();
      form.append("action", "upload");
      form.append("target", "skill");
      form.append("skill_id", skillId);
      form.append("file", file, file.name);
      upload.disabled = true;
      try {
        await edgeForm("save-image", form);
        toast("Logo saved.");
        go();
      } catch (error) {
        upload.disabled = false;
        fail(error.code, error.arg);
      }
    });
    const nav = document.createElement("div");
    nav.className = "chips";
    nav.append(upload, button("Skip for now", go));
    host.append(
      heading,
      note(`Your listing is live. Add a logo: a plain SVG up to ${Math.round(maxBytes / 1024)} KB${pngOk ? " (PNG is allowed for your account too)" : ""}. No scripts and no outside links inside the SVG. You can change it later under My skills.`),
      input,
      preview,
      nav,
    );
  }

  setStep(startStep);
}