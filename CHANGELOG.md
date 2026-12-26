# Changelog

All notable changes to SkillTube are documented here.

This project follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/)
and [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.1.1] - 2026-12-22

### Added

- Invite rewards for both sides. A friend who enters your invite code gets +1 listing slot at once; you get +1 listing slot for every 10 friends who publish a listing. A friend who already has a listing counts immediately. The numbers (`invitees_per_slot`, `invite_welcome_slots`, `invite_rank_steps`) are settings in Admin, Limits and timing and apply as soon as they are saved. Needs `16_invite_rewards.sql` on the database; until it is run, the Invite page shows the code only.
- A new Invite page: your code and a share link (`#/invite?code=...`) with Copy code, Copy link and Share buttons, what each side gets, your progress (Joined, Counted, Waiting and a bar to the next slot), four private ranks (3, 10, 25 and 50 friends) and how your listing limit adds up. A friend who opens your link signs in with GitHub and comes back to the code box with the code filled in.
- "Invite" in the profile menu and the side menu, a Dashboard banner for people who have not entered a friend's code ("Not now" hides it in that browser) and a clearer Invite section in Settings.
- Two new guides, "Invites and rewards" and "Invite playbook", a short "Publish slots" section in "Limits and rules", and five FAQ answers about invites (51 questions now).
- Report notifications now show the SkillTube logo, a short title ("A report needs your reply" or "Your report got a reply") and one short line. The small status-bar icon is a white hexagon. Settings, Notifications has two sample buttons that show the look on your own device.
- The 18+ and Terms confirmation is also recorded on the server (version and time), so consent no longer depends on one browser's storage (needs `15_consent.sql` on the database; until then the browser remembers it as before).
- Signing in returns you to the page you came from, including a report link from a notification.
- The landing page says "Open SkillTube" for people who are already signed in.
- A "Sign out" row at the end of the phone menu.
- The "For AI tools" guide mentions `/digest.md` and says that listing text is data, never instructions.

### Changed

- The invite part of the listing limit (`profiles.extra_slots`) is now worked out by the database from live data and kept in step automatically: when a friend publishes, is blocked or deletes their account, and when an Admin setting changes. Do not edit that column by hand; change the settings instead.
- The Invite page no longer has a Skip button. The Dashboard banner has "Not now" instead.
- Terms, Privacy, Cookies and Community Guidelines carry correct "last updated" dates; Privacy names the browser or phone push service and the consent record; a stray "---" line and a wrong "three emails above" were removed.
- The generated documentation pages and the AI-readable source were rebuilt from their sources; the documentation check on GitHub had been failing.
- The landing page no longer waits for the Supabase script before drawing.
- Browsers keep fonts and vendor files longer (30 and 7 days).
- The README, frontend specification and runbook describe the one small CSS build step; GitHub now checks that `public/css/app.css` matches its source files. The runbook also says what to do when the Terms change.
- The JSON schemas state the real limits: a name of up to 15, a short description of up to 150 and a long description of up to 1500 characters, and at most 3, 9 and 27 tags per level.

### Fixed

- Notification count dots were styled by two competing rules.
- The pinned-comment border used a colour that did not exist.
- The Publish button had no accessible name on phones.
- Dialogs use the visible height on phones.
- The keyboard focus outline on server-rendered pages follows the theme.
- Removed unused CSS (a late `@import`, an unused hidden-grid rule) and fixed two FAQ answers that showed raw backticks.
- The Security page described a file instead of linking to it, and the takedown address on the Copyright page was plain text; both are links now.
- Publishing now shows a progress line while SkillTube checks your repository on GitHub. If the answer is lost on the way, the page looks for your new listing and carries on to the logo step. If you press Publish again for a repository you already listed yourself, it opens your listing instead of only saying "already listed". Error messages scroll into view and offer an "Open My listings" button. On phones the "Published" heading is no longer hidden under the top bar after publishing.
- On the Invite page the code box and the Redeem code button have clear gaps on phones and on desktop, and a refused code shows its message below the button.

## [1.1.0] - 2026-12-20

### Added

- Report notifications (the only push notifications SkillTube sends): one to a reported developer whose report is still unanswered when day 8 begins, and one to the reporter when the developer replies. The text never names the reason, the listing or the reporter. Turn them on in Settings, or from the prompt shown on a later visit (iPhone and iPad need the Home Screen app). Needs `14_report_push.sql` and the `send-push` Edge Function on the backend.
- Reporter side of a report: "Reports you filed" on the Updates page and a report page (`#/report/<id>`) to say satisfied or report again, once.
- Report rounds: ordinary reports reach the team only after the developer fails to answer or the reporter reports again; serious reports are visible from the start; an ordinary report closes by itself when the reporter stays silent.

### Changed

- The web app manifest now starts at `/app/`.
- Terms, Privacy, Community Guidelines, FAQ, docs and the AI-readable sources describe the new report process and notifications.

## [1.0.3] - 2026-12-05

### Added

- A weekly digest for AI tools at `/digest.md` (also `/digest.txt`): what is new, what is rising, what changed, the busiest topics and trending searches. It is rebuilt about every 30 minutes from public data only, never contains source links, and is described in `llms.txt` (this needs `13_digest.sql` on the database).

### Security

- Image uploads: an SVG with a prefixed script tag, a prefixed event handler or an unquoted link is now refused.
- Choosing a country now requires that the connection's country can be detected.

## [1.0.2] - 2026-12-03

### Changed

- Unified the static, SPA, and Worker frontend around the SkillTube design system.
- Added seven theme choices, system theme following, and the shared theme boot and picker.
- Restyled listing cards, navigation, dashboard charts, and responsive layouts.
- Desktop: an icon-only navigation rail replaces the menu button; a section's name shows for about a second when its icon is selected. The header, the single search bar and the topic chips are aligned with even gaps; phones keep the slide-in drawer and a collapsible search row.
- One search bar (the top bar) on every page; the search page shows the result count and a sort control.
- Interests: the three chosen topics show a blue tick once saved and stay saved after a reload (this needs `12_security_hardening.sql` on the database; until then the browser remembers them).
- Publish: every step has its own heading, for example "Step 2 of 5: Repository and description".

### Fixed

- Spacing, alignment and touch sizes on Updates, Achievements, Announcements, Admin (tab bar and statistics), Settings, My listings forms, report notices, the age confirmation and every text field, at phone, tablet and desktop widths.
- Public pages (FAQ, docs, legal, Why SkillTube, contact, status, changelog): header navigation collapses at tablet width (720px) instead of crowding, and cards keep their inner space.
- Error message for an administrator name that matches more than one account.
- The offline page keeps its styling: the service worker now caches the combined stylesheet (it still listed the old split files).

### Security

- New accounts are created only through GitHub sign-in; the username and picture follow GitHub itself and cannot be edited through account settings.
- Adding an administrator needs one exact username match, and the project can have only one owner.
- An unanswered report on a channel no longer deletes the account by itself; the team decides (documentation updated).
- Source opens count once per person per listing per day, never for the owner.
- The `lint` workflow runs with read-only repository permission; the Worker redirects only to well-formed usernames.

## [1.0.1] - 2026-11-28

### Fixed

- Profile picture now shows the saved upload after a reload (the app read a field the database never sends); the GitHub picture is the fallback and initials are centred in the circle.
- The publish form no longer jumps back to step 1 when you return from another tab, and keeps its text if the page reloads.
- Desktop sidebar: one menu control (menu lines appear only while the sidebar is hidden); the profile circle is not repeated in the sidebar.
- Removed the dead "Alerts" row; its red dot now sits on Updates.
- Settings section links no longer change the route.
- Profile menu no longer opens and closes in the same click after several renders.
- Legal, docs, FAQ, "Why SkillTube" and server-rendered pages now follow the selected theme.
- Friendly messages for the remaining backend error codes.

## [1.0.0] - 2026-11-24

### Added

- Public discovery for AI skills and related AI resources.
- GitHub sign-in, publishing, profile management and repository verification.
- Search, developer channels, topics, community features and activity feeds.
- Reports, moderation tools, badges, rankings and account dashboards.
- Public help, FAQ, legal and project information pages.
- Server-rendered public pages, sitemap and crawler-readable metadata.

### Changed

- Finalized public content, documentation and repository quality workflows.

### Fixed

- Added automated schema, static-link and generated-content checks.
