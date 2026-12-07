# Validation Guide: Virtualized Explore Feed

This guide specifies checks for implementation. Except for the baseline explicitly recorded below, outcomes are pending; no virtualized source or tests exist yet.

## Prerequisites and commands

Use the README-supported Node version and npm, this branch, and installed Chrome. From the repository root:

```powershell
npm ci
npm run typecheck
npm run lint
npm run test
$env:PLAYWRIGHT_CHANNEL = 'chrome'
npm run test:e2e
npm run build
npm run start
```

If using bundled Chromium separately, follow README browser installation instructions; the required acceptance run uses Chrome. Start production only after the build succeeds, on a free port; do not run two servers on port 3000. Existing Playwright configuration manages its dev server. Use production start for a separate offline-worker/hydration smoke check; worker registration remains production-only.

The implementation task adds the pinned virtualizer dependency and updates package-lock first; npm ci above applies once those changes are committed. Do not add a dependency merely to run this planning guide.

## Deterministic scenarios

Run focused suites as they are implemented, then the whole required suite. Tests below are planned paths.

| Scenario | Verification | Expected result |
| --- | --- | --- |
| Bound and traversal | `virtualized-feed.test.tsx`, real virtualizer with controlled positive rects/window offsets/ResizeObserver, 36 and 360 distinct items | At 390×844 and 1280×800, 400–1200px fixture heights, settled start/middle/end mount at most 24 plus one focused exception; forward/reverse traversal covers every ID with no duplicates per rendered range. |
| Dynamic heights and append | Same suite plus actual Chrome layout; capture stable-ID rectangles before/after delayed size events | No overlaps or blank visible gaps after settling; two independent parity columns and 20px spacing; append/offscreen remeasurement changes the visible anchor by at most 2px without user scroll/resize/criteria change. |
| Pagination and recovery | Existing feed/criteria suites plus measured integration cases | Initial page contract is 20, default continuation 16; overlapping triggers initiate one request, errors retain loaded discoveries, retries recover, terminal status stops work. Sentinel lies below taller full column. |
| Keyboard | `virtualized-feed-focus.test.tsx` and Chrome Tab/Shift+Tab | Focused offscreen card retained, boundary traversal mounts/reveals target, true boundary exits naturally; retry/end/reset handoffs and disabled controls stay correct; no document-focus loss or trap. |
| URL and stale data | Existing search/navigation/race suites plus criteria switch at deep measured scroll | 300ms debounce, direct links/history/immediate clears intact; current result IDs only, valid clamped render range, no forced top scroll. |
| Mutation remount | `virtualized-feed-interactions.test.tsx`, controlled success/failure both actions/completion orders | Scroll pending card away, settle, return: authoritative counts or scoped rollback/error/retry; repeat guards and independent action preserved; offline cannot start new work. |
| Isolation | `virtualized-feed-isolation.test.tsx` extending existing real-boundary probes | After settled measurement baseline, changed-product displays alone render for a price event; single action leaves unrelated items unchanged; cache/entry references remain identical. Hidden prices restored on remount; stream counts do not change with scrolling. |
| SSR/fallback | `virtualized-feed-hydration.test.tsx`, server render/hydrateRoot and zero-layout RTL | Matching markup and no recoverable hydration errors; available results readable without geometry/APIs; positive geometry separately activates optimization. |
| Lifecycle | Measured Strict Mode mount/replay/unmount, invoke retained old callbacks, advance fake timers/frames | Zero owned listeners/observers/frames/timers after teardown, no disposed callbacks mutate state, one existing shared stream after replay. |
| Theme/offline/PWA | Existing theme/offline suites and Chrome production smoke | New cards use correct tokens, no theme/price coupling, offline guards/data retention/recovery remain; production navigation fallback and caching exclusions unchanged. |

Do not mock the virtualizer's range output in the measured-path tests. Controlled geometry must drive the real implementation. Keep default no-layout suites as fallback coverage. Larger fixtures remain under tests and contain resolvable unique content IDs; never import seeds into production UI.

## Browser acceptance

Extend `e2e/virtualized-feed.spec.ts` in desktop/mobile Chrome. Scroll the actual window in viewport-sized increments with overlap, collect the union of stable content IDs, wait for layout/paint-based conditions, and revisit earlier IDs. Do not equate loaded totals with simultaneous article counts. Adapt all existing helpers/journeys so original product, pagination, URL, optimistic state, prices, theme and offline checks remain covered.

Use the default 36-post production UI for genuine card/media layout. Supplement geometry acceptance with test-scoped controlled card sizes where needed; never ship debug switches. Compare positions by content ID and column, record mounted-count peaks at settled checkpoints, verify resize across 768px, and preserve the fixtures' console/page-error guard. The 360-item case is required in measured integration tests; browser default-data traversal alone is insufficient proof of scale-independent bounds.

## Hygiene and evidence

Before staging/committing review all tracked, staged and new files. Confirm every source file is at most 199 physical lines, zero explicit any types and zero lint suppression comments. Run required typecheck/lint/tests for each commit; build before delivery/push and do not bypass Husky.

Record exact commands, counts, viewport/fixture dimensions, settled mounted maxima, anchor deltas, render deltas, unchanged references and cleanup counts in planned `docs/performance/feed-virtualization.md`. Update README Performance/Known Limitations and PROJECT_MAP after verified implementation. Explain fallback rendering, focused-card exception, retained Query/geometry memory, and local media remount behavior. Document tool assistance and actual review without claiming human review.

## Actual planning baseline

Before specification commit `f53612d`, this turn ran `npm run typecheck` (pass), `npm run lint` (pass), and `npm run test` (203 tests / 38 files pass, 38.56s). No source changed. E2E 16-test count is the prior README record, not a fresh run; build and browser virtualization evidence remain pending implementation.
