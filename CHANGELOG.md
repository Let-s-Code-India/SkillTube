# Changelog

All notable changes to SkillTube are documented here.

This project follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/)
and [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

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
# 1.1.0

- Unified the static, SPA, and Worker frontend around the SkillTube design system.
- Added seven theme choices, system theme following, and the shared theme boot and picker.
- Restyled listing cards, navigation, dashboard charts, and responsive layouts.
