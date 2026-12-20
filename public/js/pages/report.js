/*
 * Purpose: One report case, seen by the developer who was reported or by the person who filed it.
 * Called by: public/js/app.js for the report route (the link inside a report notification opens it).
 * Security: Treat route parameters and backend values as untrusted; the database decides who may see or answer a case.
 */
import { call } from "../api.js";
import { showError } from "../errors.js";
import { refreshNotificationDots } from "../components/notification-dots.js";
import { toast } from "../components/toasts.js";

export const statusText = {
  open: "Waiting for the developer's reply",
  answered: "The developer replied",
  accepted: "The developer accepted the report",
  escalated: "Reported again: the SkillTube team and the developer can both see this case",
  resolved: "Closed: the reporter was satisfied",
  auto_closed: "Closed: the reporter did not respond to the developer's reply in time",
  closed_by_admin: "Decided by the SkillTube team",
  expired: "Waiting for the SkillTube team to decide",
};
const choiceText = {
  fixed: "I fixed it",
  removed: "I removed it",
  disagree: "I disagree",
  fork_credit: "Credit given to the fork or original",
  report_false: "This report is false",
  need_info: "I need more information",
};
const reasonText = {
  malware: "Malware",
  hacking_tool: "Hacking or credential theft",
  illegal: "Illegal content",
  violence_terror: "Violence or terrorism",
  copyright: "Copyright",
  spam_fake: "Spam or misleading content",
  other: "Other",
};

function node(tag, text, className = "") {
  const element = document.createElement(tag);
  if (text !== undefined) element.textContent = text;
  if (className) element.className = className;
  return element;
}
// Who wrote a line, from the point of view of the person reading.
function who(from, role) {
  if (from === "developer") return role === "developer" ? "You (developer)" : "Developer";
  if (from === "reporter") return role === "reporter" ? "You (reporter)" : "Reporter (anonymous)";
  return "SkillTube team";
}

export async function render(app, { id } = {}) {
  const error = node("div");
  app.append(error);
  if (!id) {
    app.append(node("p", "Open a report from the Updates page.", "mut"));
    return;
  }
  let c;
  try {
    c = await call("report_case", { p_report: id });
  } catch (e) {
    showError(error, e.code, e.arg);
    return;
  }
  await refreshNotificationDots();
  const card = node("article", undefined, "card");
  const title =
    c.kind === "skill"
      ? `Listing report: ${c.skill_name || "AI resource"}`
      : `Channel report${c.target_username ? `: @${c.target_username}` : ""}`;
  card.append(node("h2", title));
  card.append(node("p", `${reasonText[c.reason] || c.reason}${c.note ? ` · "${c.note}"` : ""}`));
  card.append(node("p", statusText[c.status] || c.status));
  if (c.role === "developer" && ["open", "answered", "escalated"].includes(c.status))
    card.append(node("p", `${c.days_left} day${c.days_left === 1 ? "" : "s"} left to reply.`, "mut"));
  if (c.serious) card.append(node("p", "This is a serious report, so the SkillTube team can see it from the start. A listing may be hidden while it is reviewed.", "error"));
  if (c.admin_note) card.append(node("p", `SkillTube team decision: ${c.admin_decision || ""} — ${c.admin_note}`));

  const thread = node("section", undefined, "notice-list");
  thread.append(node("h3", "Conversation"));
  if (c.dev_choice) thread.append(node("p", `${who("developer", c.role)}: ${choiceText[c.dev_choice] || c.dev_choice}${c.dev_reply ? ` — ${c.dev_reply}` : ""}`));
  for (const m of c.messages || []) thread.append(node("p", `${who(m.from, c.role)}: ${m.body}`));
  if (!c.dev_choice && !(c.messages || []).length) thread.append(node("p", "No replies yet.", "mut"));
  card.append(thread);
  app.append(card);

  const reload = async () => {
    app.replaceChildren();
    await render(app, { id });
  };
  if (c.role === "developer" && c.can_answer) app.append(developerForms(c, reload));
  if (c.role === "reporter") app.append(reporterForms(c, reload));
  const back = node("a", c.role === "reporter" ? "Back to your reports" : "Back to Updates");
  back.href = "#/updates";
  app.append(back);
}

// The reported developer: choose an answer, or add a message.
function developerForms(c, reload) {
  const wrap = node("section", undefined, "card");
  wrap.append(node("h3", "Your reply"));
  if (c.status === "escalated")
    wrap.append(node("p", "The reporter was not satisfied and reported again. Please think before you reply: the SkillTube team can read this case.", "mut"));
  const form = document.createElement("form");
  const choiceLabel = node("label", "Your response");
  const choice = document.createElement("select");
  for (const [value, text] of Object.entries(choiceText)) {
    const option = node("option", text);
    option.value = value;
    choice.append(option);
  }
  choiceLabel.append(choice);
  const replyLabel = node("label", "Reply (up to 1500 characters)");
  const reply = document.createElement("textarea");
  reply.maxLength = 1500;
  replyLabel.append(reply);
  const submit = node("button", "Send reply", "btn");
  submit.type = "submit";
  const formError = node("div");
  form.append(choiceLabel, replyLabel, formError, submit);
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    submit.disabled = true;
    try {
      await call("dev_answer_report", { p_report: c.id, p_choice: choice.value, p_reply: reply.value.trim() || null });
      toast("Your reply was sent.");
      await reload();
    } catch (e) {
      showError(formError, e.code, e.arg);
      submit.disabled = false;
    }
  });
  wrap.append(form);
  return wrap;
}

// The person who filed the report: satisfied, or report again (once).
function reporterForms(c, reload) {
  const wrap = node("section", undefined, "card");
  if (!c.can_respond) {
    wrap.append(node("p", c.status === "open" ? "The developer has not replied yet. You will get a notification when they do." : "Nothing more to do on this report.", "mut"));
    return wrap;
  }
  wrap.append(node("h3", "Are you satisfied with the reply?"));
  wrap.append(node("p", `Your choice is needed within ${c.reporter_days_left || 1} day${c.reporter_days_left === 1 ? "" : "s"}. If you do nothing, an ordinary report closes by itself and the developer's reply stands.`, "mut"));
  const error = node("div");
  const yes = node("button", "Yes, close this report", "btn");
  yes.type = "button";
  const no = node("button", "No, report again", "btn secondary");
  no.type = "button";
  const box = node("form");
  box.hidden = true;
  box.append(node("p", "Think carefully before you do this. Reporting again sends the case to the SkillTube team AND to the developer, and you can do it only once.", "error"));
  const label = node("label", "Why are you not satisfied? (3 to 1500 characters)");
  const text = document.createElement("textarea");
  text.maxLength = 1500;
  label.append(text);
  const send = node("button", "Send to the team and the developer", "btn danger");
  send.type = "submit";
  box.append(label, send);
  const act = async (satisfied, message) => {
    yes.disabled = no.disabled = send.disabled = true;
    try {
      await call("reporter_respond_report", { p_report: c.id, p_satisfied: satisfied, p_message: message });
      toast(satisfied ? "Thank you. The report is closed." : "Sent to the SkillTube team and the developer.");
      await reload();
    } catch (e) {
      showError(error, e.code, e.arg);
      yes.disabled = no.disabled = send.disabled = false;
    }
  };
  yes.addEventListener("click", () => act(true, null));
  no.addEventListener("click", () => {
    box.hidden = false;
    text.focus();
  });
  box.addEventListener("submit", (event) => {
    event.preventDefault();
    if (Array.from(text.value.trim()).length < 3) return showError(error, "BAD_LENGTH");
    act(false, text.value.trim());
  });
  const row = node("div", undefined, "dialog-actions");
  row.append(yes, no);
  wrap.append(row, box, error);
  return wrap;
}

// A short list of the reports this person filed (used on the Updates page).
export async function renderMyReports(app) {
  const section = node("section", undefined, "report-notices");
  section.append(node("h2", "Reports you filed"));
  const error = node("div");
  const list = node("div", undefined, "notice-list");
  section.append(error, list);
  app.append(section);
  let rows;
  try {
    rows = await call("my_reports");
  } catch (e) {
    showError(error, e.code, e.arg);
    return;
  }
  if (!rows.length) {
    list.append(node("p", "You have not filed any report in the last 90 days.", "mut"));
    return;
  }
  for (const r of rows) {
    const item = node("article", undefined, "card");
    const link = node("a", r.kind === "skill" ? `Listing: ${r.skill_name || "AI resource"}` : `Channel: @${r.target_username || "developer"}`);
    link.href = `#/report/${encodeURIComponent(r.id)}`;
    const heading = node("h3");
    heading.append(link);
    item.append(heading, node("p", `${reasonText[r.reason] || r.reason} · ${statusText[r.status] || r.status}`));
    if (r.can_respond) item.append(node("p", "The developer replied. Please open this report and tell us if you are satisfied.", "error"));
    list.append(item);
  }
}
