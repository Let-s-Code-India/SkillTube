# Changelog

All notable changes to SkillTube are documented here.

This project follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/)
and [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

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
