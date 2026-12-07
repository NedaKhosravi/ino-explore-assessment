# Implementation plan

Constitution reviewed: layered dependencies, 199-line cap, typed boundaries,
accessible IDs/cursors, Query/URL ownership and isolated price selectors apply.

- Add shared browser connectivity hook using useSyncExternalStore with a true
  server snapshot. Native navigator state is canonical; no Zustand duplication.
- Subscribe only in banner, action hook, load-more hook and retry/status controls.
  FeedContinuation owns its disabled state; feed/cards do not subscribe.
- Add browser event lifecycle to existing stream binding; guard retry and incoming
  callbacks offline, disconnect to cancel backoff, retry on online, remove listeners
  before release. Keep store/context identities and per-product selectors intact.
- Add App Router manifest/viewport/Apple metadata and local SVG plus PNG icons.
- Production effect registers worker with handled rejection and no update forcing.
  Versioned worker precaches a self-contained offline document and icons; only
  immutable Next static files and local icons are runtime-cached. Never cache HTML
  or RSC payloads, avoiding stale HTML/chunk pairings. Retain the old worker until
  normal browser activation, delete only obsolete caches owned by this app.
- Use RTL fake timers, controlled repositories/stream and VM worker events to
  verify behavior; extend actual-boundary render probes. Run typecheck, lint,
  Vitest, production build and desktop/mobile Playwright. No commit requested.
