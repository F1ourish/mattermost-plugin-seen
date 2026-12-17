# Changelog

## 1.1.5 - 2026-12-17

- Place the viewing indicator at the lower right of the last uploaded image, gallery or file card. Move it below the frame in a narrow pane and recalculate after resizing, collapse or preview replacement.
- Show the Web/Desktop explanation on demand via Details in the preview and full list. Support mouse and keyboard interaction in English and Russian. Keep the note open during a refresh and collapse it on reopening.
- Restore the indicator when author data changes and avoid redundant locale updates.
- Add browser coverage for attachment placement, viewer panels and keyboard navigation. Retain the plugin ID, storage format, access rules and first-view timestamps.
- Rebuild Linux amd64 and arm64 with Go 1.26.12 and x/net 0.64.0 following GO-2026-7051, GO-2026-7052 and GO-2026-6859 in the first CI run. Server application code is unchanged.
- Update ESLint, typescript-eslint and their locked development dependencies for cross-spawn, minimatch and semver advisories. The browser bundle matches 1.1.5-rc.2.

## 1.1.4

- Keep the viewing indicator at the end of its paragraph after React replaces the message's own child nodes during an edit. Prepending a description to two newline-separated links could previously leave the indicator before the message text.
- Add browser regression coverage for soft/hard line breaks, repeated edits, preservation of the paragraph and receipt control, and complex-block fallback.
- Update the pinned release compiler to Go 1.26.10 for GO-2026-6809 and golang.org/x/net to 0.62.0 for GO-2026-6866/GO-2026-6860; regenerate module checksums and the compiled-dependency/license inventory. Both server binaries are rebuilt and receive new pinned hashes.
- Update the transitive lint dependency Zod from 4.6.5 to 4.6.7 in the npm lockfile for GHSA-mrhx-c7xc-m3w5. It is a development dependency, not part of the shipped web bundle.
- Preserve backend source, receipt data, first timestamps, Web/Desktop coverage and viewport collection behavior. This candidate is not automatically published.

## 1.1.3 - 2026-10-15

- Add a persistent Web/Desktop-only scope note to the viewer preview and full list, including empty/loading/error states.
- Explain the native mobile app limitation in the plugin manifest/settings and English/Russian README.
- Preserve backend code, dependencies, receipt data, first timestamps and viewport collection behavior.

## [1.1.2] - 2026-10-12

- Packaged the current Russian and English README, documentation links and release/operations guidance; README typography uses ordinary hyphens.
- Added archive validation for ID/version, safe member paths, required documentation, relative links and executable permissions.
- Compare both packaged Linux binaries and the web bundle with the verified 1.1.1 hashes to guard against unintended runtime changes.
- Draft preparation verifies the install artifact against the SHA256 produced by the successful read-only CI job and attaches a package-validation report.
- Retained the 1.1.1 dependency fixes, plugin ID, receipt API/KV format, first-view timestamp and viewport rules. Live Mattermost and HA acceptance remain pending.

## [1.1.1] — 2026-10-11

- Updated the release compiler from Go 1.26.7 to 1.26.9 and golang.org/x/net from 0.58.0 to 0.60.0 to address the fixable advisories found in the 2026-10-10 review.
- Updated the matching indirect Go modules and regenerated the dependency/license inventory.
- Pinned the build compiler and govulncheck 1.9.0. CI now checks both source and the actual Linux amd64/arm64 binaries, plus npm audit and module integrity.
- Retained the Go symbol table for artifact scanning; release binaries still omit debug information and local source paths.
- Moved temporary archive staging outside the checkout and refreshed the packaged release/readiness/operations documentation.
- Plugin ID, backend/frontend runtime source, receipt API/storage, first-view timestamp and viewport rules remain unchanged. Live Mattermost and HA acceptance remain pending.

## [1.1.0] — 2026-10-05

- Hover preview requests only five viewers; larger lists have a Show all action with the total count.
- Full list uses a responsive 460 px dialog with a fixed header and scrollable, paginated list.
- Returning from the preview action restores focus to the message indicator.
- Added preview boundary/request-budget and full-list layout/navigation regression checks.
- Install packages now include linked project documentation and contributor guidance.
- Backend, receipt semantics, plugin ID and dependency versions remain unchanged. Live acceptance remains pending.

### Documentation prepared on 2026-10-01

- Added architecture, API, privacy, operations, testing, release-readiness and roadmap documentation.
- Added contributor guidance, a PR template and generated-file exclusions.
- Runtime source, dependency locks, plugin ID and version remain unchanged. The earlier 1.0.3 install bundle is not replaced.

## [1.0.3] — 2026-09-30

- Replaced font-dependent checkmark characters with a compact double-check SVG inspired by the supplied Telegram references.
- Rounded overlapping strokes, blue viewed / theme-based gray unviewed states, and a compact count separated from the icon.
- Accessible button labels, inline placement, viewport behavior and receipt storage remain unchanged.

## [1.0.2] — 2026-09-29

- Today's first-view timestamp explicitly displays “Сегодня, HH:mm” / “Today, HH:mm”.
- Calendar/timezone, first-view storage and viewport receipt behavior remain unchanged.
- Clarified System Console retention/public-channel settings and added configuration regression tests.
- Added a live-server acceptance runbook and result template. Live-server execution is not claimed by the package.

## [1.0.1] — 2026-09-29

### Fixed

- Deletion/write race: viewer-free tombstones prevent late receipt resurrection after a successful deletion write.
- Ambiguous time-only labels: relative yesterday and calendar dates, user timezone, year boundary and DST handling.
- Cancelled popovers no longer drain unneeded queued profile lookups; shared consumers remain supported.
- React effect dependencies and dialog cleanup found by semantic lint.

### Changed

- Per-user, bounded per-process request budget with HTTP 429 / Retry-After.
- Version-aware viewer refresh skips unchanged later pages.
- ESLint/TypeScript/React hooks gates, x/crypto 0.56.0, public README and AI disclosure.

### Deployment requirements

- Disable cluster-wide, update all app nodes, re-enable; do not run old and new writers together.
- Live Mattermost gateway/HA acceptance and repository security-reporting setup remain required before public production support claims.
- Plugin ID and viewport dwell rules are unchanged; no system database schema changes.

## [1.0.0] — Pending public release

This version was built locally. A public release has not been approved by the architecture/security audit.

### Added

- Author-only viewport receipts with a first server-recorded timestamp.
- Native Mattermost profile lookup and configurable display-name fallback.
- Compact viewer lists, time display, scrolling, Russian/English labels and theme support.
- Bounded delivery retry state, terminal-outcome cache, shared profile cache and read cooldown.
- Background list refresh with preserved loaded rows and keyboard focus.
- Server race tests, frontend unit tests, mock-host browser tests and version consistency checks.

### Fixed relative to earlier candidates

- Expired storage was incorrectly treated as a successful receipt.
- Temporary host API failures were conflated with denied access.
- Missing summaries could prevent indicators from recovering after reconnect.
- Terminal outcomes could fill the delivery queue and reject new observations.
- Background refresh discarded loaded pages and unnecessarily reloaded profiles.

### Compatibility

- Plugin ID remains `ru.internal.mattermost.seen`.
- Existing receipt API field names, including `seen_at`, are retained.
- No Mattermost system database migration; no direct system-user-table reads.

### Known release-review items

- Resolve the confirmed race between receipt creation and deletion cleanup.
- Complete live gateway spoofing/CSRF and two-node HA acceptance tests.
- Audit the actual publication repository and its history; sanitize internal operational documentation.
- Add semantic frontend linting and verify a private security reporting channel.
- Continue tracking module-level advisories even where govulncheck reports no reachable vulnerable symbols.
