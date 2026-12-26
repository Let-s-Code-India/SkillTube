/*
 * Purpose: Render the invite page: the person's code and link, the rewards for both sides, progress, and code entry.
 * Called by: public/js/app.js for the invite route.
 * Security: Treat route parameters and backend values as untrusted; backend authorization remains authoritative.
 */
import { call } from "../api.js";
import { showError } from "../errors.js";
import { toast } from "../components/toasts.js";

const RANK_NAMES = ["Connector", "Builder", "Ambassador", "Champion"];
const CODE_PATTERN = /^[A-Z0-9]{10}$/;

// Build one element with optional text and class.
function el(tag, text, className) {
  const node = document.createElement(tag);
  if (text !== undefined && text !== null) node.textContent = text;
  if (className) node.className = className;
  return node;
}

// "+1 listing slot", "+3 listing slots".
function slots(count) {
  return `+${count} listing slot${count === 1 ? "" : "s"}`;
}

// Read a well-formed invite code from the route (#/invite?code=...), or "".
function codeFromRoute(route) {
  const raw = new URLSearchParams(String(route || "").split("?")[1] || "").get("code") || "";
  const code = raw.trim().toUpperCase();
  return CODE_PATTERN.test(code) ? code : "";
}

// True when the route asks for the code box to be open (#/invite?enter=1), for example from the Dashboard banner.
function wantsEntry(route) {
  return new URLSearchParams(String(route || "").split("?")[1] || "").get("enter") === "1";
}

// Copy text to the clipboard; false when the browser refuses.
async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

// Load the invite overview; if the newer backend function is not installed yet, fall back to the basic state.
async function load() {
  try {
    return { full: true, data: await call("invite_overview") };
  } catch (error) {
    if (error.code !== "SERVER_ERROR") throw error;
  }
  const state = await call("me_state");
  return {
    full: false,
    data: {
      code: state?.invite_code ?? null,
      ready: true,
      can_redeem: state?.invite_prompt_done === false,
      invited: false,
      welcome_slots: 0,
    },
  };
}

// The share text that goes with the link.
function shareText(data) {
  const reward = data.welcome_slots > 0 ? " and we both get bonus listing slots" : "";
  return `I publish my AI resources on SkillTube. Join with my invite code ${data.code}${reward}.`;
}

// The reward cards: what a friend gets and what the inviter gets.
function rewardsCard(data) {
  const card = el("section", undefined, "card");
  card.append(el("h2", "Invite a developer. You both get rewarded."));
  card.append(
    el(
      "p",
      "Share your code or link. When a friend joins with it, you earn more listing slots as your friends publish.",
      "mut",
    ),
  );
  const grid = el("div", undefined, "invite-rewards");
  if (data.welcome_slots > 0) {
    const friend = el("article", undefined, "invite-reward");
    friend.append(
      el("span", "Your friend gets"),
      el("strong", slots(data.welcome_slots)),
      el("span", "right away, when they enter your code"),
    );
    grid.append(friend);
  }
  const mine = el("article", undefined, "invite-reward");
  const per = Number(data.per_slot) || 10;
  mine.append(
    el("span", "You get"),
    el("strong", slots(1)),
    el("span", per === 1 ? "for every friend who publishes a listing" : `for every ${per} friends who publish a listing`),
  );
  grid.append(mine);
  card.append(grid);
  return card;
}

// The code, the link, and the buttons that copy or share them.
function codeCard(data) {
  const card = el("section", undefined, "card");
  card.append(el("h3", "Your invite code"));
  const code = el("p", data.code || "-", "invite-code");
  code.setAttribute("aria-label", "Your invite code");
  card.append(code);
  const link = `${location.origin}/#/invite?code=${data.code}`;
  const label = el("label", "Your invite link", "field");
  const input = el("input");
  input.type = "text";
  input.readOnly = true;
  input.value = link;
  input.addEventListener(
    "focus",
    /* Select the whole link so a long press can copy it. */
    () => input.select(),
  );
  label.append(input);
  card.append(label);
  const actions = el("div", undefined, "page-actions");
  const copy = (text, done) => async () => {
    if (await copyText(text)) toast(done);
    else {
      input.focus();
      toast("Copy is not available here. Select the text and copy it.");
    }
  };
  const copyCode = el("button", "Copy code", "btn");
  copyCode.type = "button";
  copyCode.addEventListener("click", copy(data.code, "Code copied."));
  const copyLink = el("button", "Copy link", "btn secondary");
  copyLink.type = "button";
  copyLink.addEventListener("click", copy(link, "Link copied."));
  actions.append(copyCode, copyLink);
  if (typeof navigator.share === "function") {
    const share = el("button", "Share", "btn secondary");
    share.type = "button";
    share.addEventListener(
      "click",
      /* Open the phone's share sheet; closing it is not an error. */
      async () => {
        try {
          await navigator.share({ title: "Join me on SkillTube", text: shareText(data), url: link });
        } catch {
          /* The person closed the share sheet. */
        }
      },
    );
    actions.append(share);
  }
  card.append(actions);
  return card;
}

// Progress toward the next slot and the next rank, plus how the listing limit adds up.
function progressCard(data) {
  const card = el("section", undefined, "card invite-progress");
  card.append(el("h3", "Your progress"));
  const stats = el("div", undefined, "invite-stats");
  for (const [value, label] of [
    [data.joined, "Joined"],
    [data.counted, "Counted"],
    [data.pending, "Waiting"],
  ]) {
    const cell = el("div");
    cell.append(el("strong", String(Number(value) || 0)), el("span", label));
    stats.append(cell);
  }
  card.append(stats);

  const per = Number(data.per_slot) || 10;
  const left = Number(data.next_slot_in) || per;
  const bar = el("progress");
  bar.max = per;
  bar.value = per - left;
  bar.setAttribute("aria-label", "Progress to your next listing slot");
  card.append(bar);
  const earned = Number(data.slots_from_friends) || 0;
  card.append(
    el(
      "p",
      `${left} more counted friend${left === 1 ? "" : "s"} until your next listing slot.` +
        (earned > 0 ? ` You have earned ${slots(earned).slice(1)} from friends so far.` : ""),
    ),
  );

  const steps = (Array.isArray(data.rank_steps) ? data.rank_steps : [])
    .map(Number)
    .filter((step) => Number.isInteger(step) && step > 0)
    .sort((a, b) => a - b)
    .slice(0, RANK_NAMES.length);
  if (steps.length) {
    const counted = Number(data.counted) || 0;
    const list = el("ul", undefined, "invite-ranks");
    list.setAttribute("aria-label", "Invite ranks");
    steps.forEach((step, index) => {
      const item = el("li", `${RANK_NAMES[index]} · ${step} friends`);
      if (counted >= step) {
        item.className = "is-reached";
        item.append(el("span", " (reached)", "visually-hidden"));
      }
      list.append(item);
    });
    card.append(list);
    const next = steps.findIndex((step) => counted < step);
    card.append(
      el(
        "p",
        next === -1
          ? "You reached the top rank. Thank you for building the community."
          : `Next rank: ${RANK_NAMES[next]} at ${steps[next]} friends (${steps[next] - counted} to go).`,
        "mut",
      ),
    );
  }

  const limit = Number(data.publish_limit);
  if (Number.isFinite(limit) && data.publish_limit !== null) {
    const base = Number(data.base_limit) || 0;
    const extra = Number(data.extra_slots) || 0;
    const ladder = Math.max(limit - base - extra, 0);
    const welcome = Number(data.welcome_earned) || 0;
    const parts = [`${base} to start`];
    if (ladder > 0) parts.push(`+${ladder} for views and followers`);
    if (welcome > 0) parts.push(`+${welcome} welcome`);
    if (earned > 0) parts.push(`+${earned} from friends`);
    card.append(
      el("p", `Your listing limit is ${limit} (${parts.join(", ")}). You use ${Number(data.listings_used) || 0} of them.`),
    );
  }

  const more = el("details", undefined, "faq-item");
  more.append(
    el("summary", "What counts as a friend?"),
    el(
      "p",
      "A friend counts once their first listing is live, right away if they already have one. Friends who are blocked or who delete their account do not count. One code per person. Fake or duplicate accounts can lose their rewards.",
    ),
  );
  card.append(more);
  return card;
}

// The code-entry box (a disclosure that can start open), or a note about what already happened.
function redeemCard(data, prefill, onDone, open) {
  if (!data.can_redeem) {
    const note = el("section", undefined, "card");
    if (data.invited) {
      note.append(el("h3", "You joined with a friend's code"));
      const who = data.invited_by ? `@${data.invited_by}'s` : "a friend's";
      const got = Number(data.welcome_earned) || 0;
      note.append(el("p", `You joined with ${who} code${got > 0 ? ` and received ${slots(got)}` : ""}.`, "mut"));
    } else if (data.ready === false) {
      note.append(el("h3", "Almost there"));
      note.append(el("p", "Finish the GitHub account check to use or share an invite code.", "mut"));
    } else {
      note.append(el("p", "You have already handled the invite prompt.", "mut"));
    }
    return note;
  }
  const welcome = Number(data.welcome_slots) || 0;
  const card = el("details", undefined, "card invite-enter");
  card.open = Boolean(open);
  const summary = el("summary");
  summary.append(
    el("strong", "Have a friend's code?"),
    el("span", welcome > 0 ? ` Enter it for ${slots(welcome)}.` : " Enter it so your friend is rewarded.", "mut"),
  );
  card.append(summary);
  card.append(
    el(
      "p",
      welcome > 0
        ? `Enter it and you get ${slots(welcome)} right away. Your friend is rewarded once you publish your first listing.`
        : "Enter it so your friend is rewarded once you publish your first listing.",
      "mut",
    ),
  );
  const form = el("form", undefined, "invite-form");
  const label = el("label", "Invite code", "field");
  const input = el("input");
  input.type = "text";
  input.maxLength = 10;
  input.autocomplete = "off";
  input.autocapitalize = "characters";
  input.spellcheck = false;
  input.value = prefill;
  input.setAttribute("aria-label", "Invite code");
  label.append(input);
  const redeem = el("button", "Redeem code", "btn");
  redeem.type = "submit";
  const actions = el("div", undefined, "page-actions");
  actions.append(redeem);
  const error = el("div");
  form.append(label, actions, error);
  card.append(form);
  form.addEventListener(
    "submit",
    /* Check the code locally, then ask the backend to accept it. */
    async (event) => {
      event.preventDefault();
      const code = input.value.replace(/\s+/g, "").toUpperCase();
      if (!CODE_PATTERN.test(code)) {
        showError(error, "INVITE_NOT_FOUND");
        return;
      }
      redeem.disabled = true;
      try {
        await call("redeem_invite", { p_code: code });
        toast("Invite code accepted.");
        onDone();
      } catch (e) {
        showError(error, e.code, e.arg);
      } finally {
        redeem.disabled = false;
      }
    },
  );
  return card;
}

// Draw the whole page; "won" adds the welcome-reward callout after a successful code, "enter" opens the code box.
async function draw(app, prefill, won, enter) {
  let loaded;
  try {
    loaded = await load();
  } catch (error) {
    showError(app, error.code, error.arg);
    return;
  }
  const { full, data } = loaded;
  const page = el("div", undefined, "invite-page");
  if (won) {
    const got = Number(data.welcome_earned) || 0;
    const limit = Number(data.publish_limit);
    page.append(
      el(
        "p",
        got > 0
          ? `Welcome reward unlocked: ${slots(got)}.${Number.isFinite(limit) && data.publish_limit !== null ? ` Your listing limit is now ${limit}.` : ""}`
          : "Invite code accepted.",
        "invite-win",
      ),
    );
  }
  // Someone who arrived with a friend's link, or asked to enter a code, gets the open code box first.
  const entryFirst = Boolean(data.can_redeem) && (Boolean(prefill) || Boolean(enter));
  const redeem = redeemCard(
    data,
    prefill,
    () => {
      try {
        history.replaceState(null, "", "#/invite");
      } catch {
        /* The address bar keeps the code; the form is gone anyway. */
      }
      app.replaceChildren();
      draw(app, "", true, false);
    },
    entryFirst || !full,
  );
  if (!full) {
    const section = el("section", undefined, "card");
    section.append(el("h2", "Invite a developer"));
    section.append(el("p", data.code ? `Your invite code: ${data.code}` : "Your invite code is not available."));
    page.append(section, redeem);
  } else if (data.ready === false) {
    page.append(redeem);
  } else {
    if (entryFirst) page.append(redeem);
    page.append(rewardsCard(data));
    if (data.can_redeem && !entryFirst) page.append(redeem);
    page.append(codeCard(data), progressCard(data));
    if (!data.can_redeem) page.append(redeem);
    const docs = el("p", undefined, "mut");
    const rules = el("a", "Invites and rewards");
    rules.href = "/docs/invites-and-rewards/";
    const playbook = el("a", "Invite playbook");
    playbook.href = "/docs/invite-playbook/";
    docs.append("Read more: ", rules, " · ", playbook);
    page.append(docs);
  }
  app.append(page);
  // The welcome message is at the top; bring it into view if the person was lower down the page.
  if (won) page.querySelector(".invite-win")?.scrollIntoView?.({ block: "start" });
}

// Render the invite route into its container.
export async function render(app, context = {}) {
  await draw(app, codeFromRoute(context.route), false, wantsEntry(context.route));
}
