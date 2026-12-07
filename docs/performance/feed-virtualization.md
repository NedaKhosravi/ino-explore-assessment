# Feed virtualization: measured evidence

Verified on 2026-12-08 on `feat/virtualized-feed`, against the working-tree implementation based on `1a96bb9`. These results describe DOM/render correctness, not a frame-rate or device timing benchmark.

## Window and responsive fallback

The feed uses `@tanstack/react-virtual@3.14.32` (virtual-core 3.19.17). Desktop has two single-lane window virtualizers over fixed even/odd partitions; mobile has one active sequence. The union is rendered in global order with entity keys, a full-height spacer and independently measured wrappers. Each desktop column is `(listWidth - 20) / 2` pixels; the second starts at `columnWidth + 20`. Both use 20px vertical gaps and overscan 3.

Server/initial-client markup is identical and CSS-responsive: two parity column containers become display-contents on mobile, with each item's explicit order restoring the visual sequence. After hydration, mobile flattens to sequential DOM. The fallback's aria-owns describes logical item order while parity containers exist. Without positive measurements/ResizeObserver, the readable unwindowed fallback remains; production Chrome verified desktop parity and mobile order with measurement support disabled. No second responsive card tree or hydration suppression is added.

Activating virtualization may remount fallback cards once because parity container parents change. This is a presentation transition: transaction, feedback and stream owners remain outside cards. Query/URL/live state are unaffected. SSR/fallback rendering is explicitly exempt from mounted-count bounds.

## Deterministic mounted-count measurements

The real virtualizer runs against controlled 400/800/1200px heights, window offsets and ResizeObserver notifications. Tests scroll forward in overlapping 600px steps, gather stable IDs, return to the start, and assert cleanup.

| Viewport | Loaded cards | Peak mounted during traversal | Distinct IDs reached |
| --- | ---: | ---: | ---: |
| 390×844 | 36 | 8 | 36 |
| 1280×800 | 36 | 16 | 36 |
| 390×844 | 360 | 8 | 360 |
| 1280×800 | 360 | 16 | 360 |

All are below the 24-card fixture bound; one focused offscreen card may additionally be pinned. Counts depend on card geometry and viewport, not a universal maximum for arbitrary tiny cards. Production Chrome initially mounted 8 default-data cards at 1280×800 and 4 at 390×844, with 20 discoveries loaded.

## Dynamic heights, reading anchor and focus

Each wrapper routes column-local data-index/ref measurement to its owning virtualizer. Document origin is refreshed for width/banner/ancestor layout changes and subtracted from item start. Width changes invalidate size caches; append retains IDs and parity.

Both library instances disable automatic size-change scrolling, and the positioned list disables browser scroll anchoring. One layout effect compares the first visible card's current top with its last committed top, applying at most one nonanimated correction after a batched geometry change. Width/criteria/user-scroll changes invalidate correction eligibility. No application correction timer/frame is introduced; active-effect guards and component lifetime reject disposed work.

Measured tests prove append node identity, max 2px displacement, responsive resizing, clamped current-criteria ranges and Strict Mode observer cleanup. Real desktop/mobile Chrome tests enlarge an offscreen predecessor by 700px while tracking the first visible card; both satisfy the 2px limit. A first test version tracked a different fully visible card while resizing the renderer's partial anchor; the test was corrected to exercise the documented offscreen-predecessor case.

Focus pins one card. Boundary Tab/Shift+Tab mounts the logical target, transfers focus once after layout and permits exit at actual boundaries. A regression test proves completed transfers cannot replay or steal focus on later row updates. Disabled-only target cards are skipped. Native controls inside a card retain their behavior. Existing Retry/feed/end/reset handoffs remain tested. Expired price cues and native media playback are local and need not resume after recycling.

## Isolation and shared feedback

The existing real-boundary price probe and optimistic reference-stability suites now run in both ordinary fallback and positively measured windowing modes.

- At a settled stationary viewport, an accepted product event renders only matching price displays, including repeated instances: zero FeedList, FeedItem, ProductCard, unrelated price or status render deltas.
- Status changes render only the status boundary. Theme changes produce zero deltas across all instrumented feed/price/status boundaries. Connectivity preserves card/item render isolation and exact Query/price-map references.
- Like/Save success and scoped rollback produce zero unrelated item renders, preserve untouched item/page/product references, and retain independent action results.
- Hidden-product updates appear on remount. Scrolling does not add stream subscriptions; Strict Mode leaves one price listener and one status listener, and unmount removes both. Captured obsolete callbacks cannot change disposed price state.

Pending locks already belonged to the session coordinator. Only failure flags moved from mount-local state into a coordinator-owned vanilla Zustand store with per-key boolean selectors. Transactions clear/settle feedback independently of mounted observers. Tests cover each action's absent-card failure/retry/success, pending remount repeat guards, and Save-success/Like-rollback in either completion order. Offline cannot start actions or pagination.

## Memoization and lifecycle decisions

Existing FeedItem memo is retained because immutable row/product props let unrelated articles skip Query patches and geometry-only parent renders. Virtualizer partition useMemo and content-key useCallback preserve sequence/key-cache identities while rows are unchanged. Existing stream/context/action subscription boundaries remain. No blanket ProductCard/primitive memoization or direct DOM mutation mode was added.

Virtualizer-owned resize/scroll observers and core debounce work are released with their hooks. Application geometry listeners/observers use explicit cleanup and active guards; focus transfer microtasks have cleanup guards. Controlled teardown verifies zero remaining geometry observers/media listeners, while existing lifecycle suites cover producer/reconnect/feedback timers separately.

## Delivery and limits

Automated browser coverage retains all 16 prior journeys and adds four measured scrolling/layout/focus cases, for 20 passing Chrome desktop/mobile tests. The production build passes. Production Chrome also verified service-worker control after normal reload, 13 cached shell/static assets, offline action/stream pause, navigation fallback and online recovery at both sizes, with zero runtime/hydration errors.

Windowing bounds mounted UI, not retained Query pages, geometry metadata or the transient feedback ledger. Feedback lasts for the session; durable feeds, offline writes, production transports and cross-browser/screen-reader audits remain out of scope. The 360-card fixture is deterministic integration coverage; real Chrome uses the production 36-card feed and test-scoped sizing for anchor checks.

Codex implemented and reviewed these changes, ran the automated checks and Chrome smoke tooling, and recorded these measurements. No independent human review, production traffic profile or FPS claim is made. Exact final command outcomes are recorded in the feature quickstart and README.


Final unit/integration gate: **228/228 tests in 47 files**, 68.97s. Final typecheck, lint, production build, whitespace and source-hygiene checks pass. All 40 implementation tasks are marked complete; no new implementation commit is claimed.
