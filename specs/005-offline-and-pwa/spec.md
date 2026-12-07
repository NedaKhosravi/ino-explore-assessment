# Offline-Aware UX & PWA Support

## Scope and user value
Users can install Explore, retain loaded discoveries during connectivity loss,
and understand why new actions and live updates are paused. No offline mutation
queue, persisted feed, push notifications, or remote media cache is included.

## Acceptance
1. Manifest provides standalone identity, start URL, token colors, valid app icons,
   and Apple metadata; viewport supplies light/dark theme colors without restricting zoom.
2. Production alone registers a framework-free worker. Navigations use network
   first with a precached offline document; immutable static assets use cache first.
   RSC, APIs, non-GET, remote media, and development traffic bypass caching.
3. Connectivity initializes consistently during SSR/hydration and synchronizes on
   mount. Offline status explains retained content and paused prices/actions.
   Online recovery displays a three-second confirmation with timer cleanup.
4. Like/Save, retries, and manual/observer pagination cannot initiate offline work.
   Existing in-flight mutations retain their normal reconciliation/rollback policy.
5. Offline stops stream/reconnect work, retains last prices, and online restarts
   bounded recovery. Explicit retry remains available after exhaustion while online.
6. Connectivity never enters the price store. Offline transitions and price events
   do not render ProductCards or mutate Query feed data unnecessarily.
7. Deterministic tests cover connectivity, cleanup, guards, recovery, manifest,
   caching exclusions, and render isolation. All requested verification gates pass.
