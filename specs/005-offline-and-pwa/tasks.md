# Ordered implementation tasks

- [x] T001 Add manifest, viewport, Apple metadata and valid icons.
  Verify manifest contracts and icon dimensions. Suggested: feat(pwa): add install metadata
- [x] T002 Add safe worker, offline document and production registration (after T001).
  Verify cache policy, exclusions, fallback and registration failure handling.
  Suggested: feat(pwa): cache static shell with offline fallback
- [x] T003 Add hydration-safe connectivity hook and accessible timed banner.
  Verify offline/mount/recovery/timer/listener cleanup.
  Suggested: feat(offline): report connectivity changes
- [x] T004 Guard mutations, pagination/retries and integrate stream recovery (after T003).
  Verify no offline calls/optimistic patches, online recovery and unchanged card renders.
  Suggested: feat(offline): pause actions and recover live prices
- [x] T005 Update map/README and run all delivery gates (after T001–T004).
  Record actual outcomes and git status; leave changes uncommitted.
  Suggested: docs(pwa): document caching and connectivity limits

## Verification — 2026-12-07

All five requested commands passed: typecheck, lint (zero warnings), Vitest
(203 tests in 38 files), production build, and Playwright with Chrome
(16 desktop/mobile tests). Additional production Chrome smoke verified worker
control, 14 cached assets, offline reload fallback and online retry recovery
with zero page errors. Actual-boundary probes confirm no ProductCard/FeedItem
renders on connectivity changes and preserve existing price-event isolation.
Source line/prohibited-construct scans and diff review passed. Git status:
`feat/offline-and-pwa`, 12 modified tracked files and 22 new files; nothing
staged or committed. README documents limits, controls and reproducible checks.
