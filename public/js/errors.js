/*
 * Purpose: Map backend error codes to friendly messages and display them safely.
 * Called by: the app entry point and related browser modules.
 * Security: Treat server error text as untrusted and render it as text.
 */
const table = {
  LOGIN_REQUIRED: "Please sign in with GitHub first.",
  ACCOUNT_NOT_READY:
    "Your account is not ready. Finish sign-in setup and try again.",
  ACCOUNT_BLOCKED: "This account is blocked. Contact the SkillTube team.",
  UNDER_AGE: "SkillTube is only for people aged 18 or older.",
  ACCOUNT_TOO_YOUNG:
    "Your GitHub account must be at least 3 months old to use SkillTube.",
  NETWORK_ERROR:
    "SkillTube could not reach its server. Check your connection and try again.",
  SETUP_TIMEOUT:
    "Setting up your account is taking longer than usual. Please try again.",
  COUNTRY_MISMATCH: "Choose the country where you currently live.",
  COUNTRY_UNVERIFIED: "Your country could not be verified.",
  COUNTRY_LOCKED: "Country changes are locked for now.",
  BAD_COUNTRY: "Choose a valid country.",
  PUBLISH_LIMIT: "You have reached your current publish limit.",
  REPO_ALREADY_LISTED:
    "This repository is already listed. If you listed it, look in My listings.",
  PUBLISH_UNCERTAIN:
    "We could not confirm that the listing was published. Open My listings to check before you publish again.",
  REQUEST_TIMEOUT:
    "SkillTube is taking longer than usual. Open My listings to check before you publish again.",
  REPO_LISTED_DELETED:
    "You deleted a listing for this repository. Open My listings and press Undo delete while it is available.",
  EDIT_LOCKED: "This item is locked from editing for now.",
  NOT_YOUR_SKILL: "This listing belongs to another developer.",
  TAGS_COUNT: "Choose the required number of tags.",
  TAGS_DUPLICATE: "Tags must be unique.",
  TAGS_BAD_TOPIC: "Choose only valid main topics.",
  PICK_THREE_TOPICS: "Choose exactly three topics.",
  READ_ONLY: "SkillTube is in read-only mode.",
  SIGNUPS_PAUSED: "New sign-ups are paused.",
  STAR_LIMIT: "You have reached the star limit.",
  CANNOT_STAR_OWN: "You cannot star your own listing.",
  FOLLOW_LIMIT: "You have reached the follow limit.",
  CANNOT_FOLLOW_SELF: "You cannot follow your own channel.",
  DEVELOPER_NOT_FOUND: "This developer could not be found.",
  INVITE_ALREADY_HANDLED: "The invite prompt has already been completed.",
  INVITE_NOT_FOUND: "That invite code could not be found.",
  INVITE_SELF: "You cannot use your own invite code.",
  COMMENT_EMPTY: "Write a comment first.",
  COMMENT_TOO_LONG: "This comment is too long.",
  COMMENT_LIMIT_SKILL:
    "You already commented on this listing in the last 24 hours.",
  COMMENT_LIMIT_DAY: "You reached your daily comment limit.",
  COMMENT_NOT_FOUND: "This comment could not be found.",
  PARENT_NOT_FOUND: "The comment you are replying to is no longer available.",
  PIN_ONLY_COMMENTS: "Only top-level comments can be pinned.",
  PIN_LIMIT: "This listing has reached its pinned-comment limit.",
  BAD_LENGTH: "Enter text between 1 and 1500 characters.",
  REPORT_CLOSED: "This report is already closed or can no longer be answered.",
  PUSH_UNSUPPORTED: "This browser cannot receive notifications.",
  PUSH_NEEDS_INSTALL: "On iPhone and iPad, add SkillTube to your Home Screen first, then open it from there.",
  PUSH_DENIED: "Notifications were not allowed. You can allow them in your phone or browser settings.",
  BAD_SUBSCRIPTION: "This device could not be registered for notifications. Please try again.",
  REPORT_NOT_FOUND: "This report could not be found.",
  BAD_CHOICE: "Choose a valid response.",
  REPLY_TOO_LONG: "Your report response must be 1500 characters or fewer.",
  REPORT_LIMIT_TARGET: "You already reported this target in the last 24 hours.",
  REPORT_LIMIT_DAY: "You reached your daily report limit.",
  REPORT_ONE_TARGET: "Choose exactly one listing or channel to report.",
  BAD_REASON: "Choose a valid report reason.",
  NOTE_TOO_LONG: "Your report note must be 150 characters or fewer.",
  CANNOT_REPORT_OWN: "You cannot report your own listing or channel.",
  NOT_ADMIN: "This area is restricted.",
  NOT_ADMIN_WRITER: "This action requires an administrator.",
  OWNER_ONLY: "This action is restricted to the project owner.",
  REASON_REQUIRED: "Enter a reason of at least three characters.",
  NOT_A_SKILL_REPORT: "This action applies only to listing reports.",
  BAD_DECISION: "Choose a valid moderation decision.",
  ONE_TARGET: "Choose exactly one listing or channel.",
  UNKNOWN_SETTING: "That setting does not exist.",
  WRONG_TYPE: "The setting value must keep its existing data type.",
  USER_NOT_FOUND: "That user could not be found.",
  AMBIGUOUS_USERNAME:
    "More than one account uses that username. Ask the person for their exact GitHub profile.",
  BAD_ROLE: "Choose a supported administrator role.",
  BAD_TIMES: "The end time must be after the start time.",
  ONE_PER_DAY: "Only one announcement can be created per day.",
  TITLE_REQUIRED: "Enter an announcement title.",
  ANNOUNCEMENT_TOO_BIG: "The announcement is too large.",
  BAD_SETTING_VALUE: "Enter a valid JSON value for this setting.",
  GITHUB_UNAVAILABLE: "GitHub is unavailable. Please try again shortly.",
  GITHUB_TOKEN_MISSING:
    "Your GitHub permission ended. Use Reconnect GitHub, then publish again.",
  BAD_REQUEST: "The request is not valid.",
  BAD_NAME: "The listing name must be 2 to 15 characters.",
  BAD_SHORT: "The short description must be 10 to 150 characters.",
  BAD_LONG: "The long description must be 30 to 1500 characters.",
  BAD_REPO_URL: "Paste a public GitHub repository link.",
  REPO_NOT_FOUND: "This repository could not be found.",
  REPO_PRIVATE: "The repository must be public.",
  NOT_REPO_OWNER:
    "Only people with push or admin access can list this repository.",
  GITHUB_MISMATCH: "Your GitHub account does not match this session.",
  FILE_TOO_BIG: "The image is larger than the allowed size.",
  PNG_NOT_ALLOWED: "PNG upload is not available for this account.",
  BAD_IMAGE: "Choose a valid SVG or allowed PNG image.",
  UNDO_EXPIRED: "The deletion can no longer be undone.",
  SKILL_NOT_FOUND: "This listing could not be found.",
  BAD_ACTION: "This action is not valid.",
  TAGS_REQUIRED: "Choose all 39 tags.",
  TOO_MANY_TAGS: "Choose no more than five profile tags.",
  NO_GITHUB: "This account is not linked to GitHub.",
  NO_LINKS: "Links are not allowed in comments.",
  SOURCE_UNAVAILABLE:
    "The source repository link could not be opened. Please try again.",
  NOT_YOURS: "This action belongs to another account.",
  BAD_SVG:
    "This SVG cannot be used: it contains scripts, event handlers or links to outside addresses. Export a plain SVG and try again.",
  NO_FILE: "Choose an image file first.",
  BAD_SKILL: "This listing could not be found.",
  BAD_TARGET: "This action is not valid.",
  BAD_TOPIC: "Choose only valid main topics.",
  TAGS_BAD_TEXT:
    "Tags may use lower-case letters, numbers, spaces and + # . - only, up to 10 characters.",
  SERVER_ERROR: "Something went wrong. Please try again.",
};
// Look up a friendly message for a backend error code.
export function errorMessage(code, arg) {
  const key = String(code || "SERVER_ERROR").split(":")[0];
  let message = table[key] || table.SERVER_ERROR;
  if (
    arg &&
    (key === "PUBLISH_LIMIT" ||
      key === "EDIT_LOCKED" ||
      key === "COUNTRY_LOCKED")
  ) {
    message += ` ${arg}`;
  }
  if (arg && key === "ACCOUNT_TOO_YOUNG")
    message += ` Please come back in ${arg} day${Number(arg) === 1 ? "" : "s"}.`;
  if (arg && key === "COMMENT_TOO_LONG")
    message = `This comment must be no more than ${arg} characters.`;
  return message;
}
// Show error.
export function showError(target, code, arg) {
  const el =
    typeof target === "string" ? document.querySelector(target) : target;
  if (!el) return;
  el.textContent = errorMessage(code, arg);
  el.className = "error";
}