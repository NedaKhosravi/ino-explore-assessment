# Ino Social Commerce — Explore Frontend Technical Assessment

Discover creator posts and linked products, Like/Save with optimistic rollback, search/filter through shareable URLs, and receive live prices without re-rendering the feed.

**Delivered:** 36 posts, 30 products, 8 creators; windowed responsive masonry, pagination and recovery states; accessible controls; isolated prices and bounded reconnects; persistent, hydration-safe Dark Mode; offline-aware controls and installable PWA metadata. Offline/PWA verification is recorded below; earlier verification records retain their historical counts.

## Quick Start — Zero Config

**Prerequisites:** Node.js `^20.19.0` or `>=22.12.0` and npm. Verified with Node `20.20.2` and npm `11.6.1`.

```sh
npm install
npm run dev
```

Open [localhost:3000](http://localhost:3000). **No manual `.env` setup, credentials, database, or backend service is required.** Mock services run in memory by default. Remote fixture images/videos need internet access; unavailable media has an accessible fallback.

| Command | Purpose |
| --- | --- |
| `npm install` | Install dependencies and activate Husky via `prepare` |
| `npm ci` | Alternative: reproduce the committed lockfile exactly |
| `npm run dev` | Start Next.js development server on port 3000 |
| `npm run build` | Create the production build |
| `npm run start` | Serve that build on port 3000 |
| `npm run typecheck` | Strict TypeScript checks without emitting files |
| `npm run lint` | ESLint with zero permitted warnings |
| `npm test` | Run all Vitest tests once, with two workers by default |
| `npx playwright install chromium` | Install the browser for the optional E2E suite |
| `npm run test:e2e` | Run desktop and mobile Chromium journeys; starts Next automatically |
| `npm run test:e2e:ui` | Open Playwright's interactive test runner |

Optional browser tests after installation:

```sh
npx playwright install chromium
npm run test:e2e
```

On Linux CI, use `npx playwright install --with-deps chromium`. Playwright starts
`npm run dev` at `http://127.0.0.1:3000`; a local server there is reused outside CI.
Stop stale servers first. If browser downloads are unavailable and Google Chrome
is already installed, PowerShell can use `$env:PLAYWRIGHT_CHANNEL = 'chrome'`
before `npm run test:e2e`; omit the variable to use bundled Chromium.

Stop the development server before production build/start. Run build and standalone typecheck sequentially: Next regenerates types that TypeScript includes.

## Tech Stack & Trade-offs

| Tool | Why it fits this assessment | Concrete trade-off |
| --- | --- | --- |
| Next.js App Router + React | Required routing, server/client composition and URL navigation | More lifecycle complexity than a client-only SPA; interactive feed stays client-side |
| TypeScript strict mode | Checked domain/service contracts and adapter substitution | Extra types and runtime boundary validation |
| Tailwind CSS | Semantic tokens and responsive, accessible primitives | Verbose classes; primitives centralize repeated styles/behavior |
| TanStack Query | Infinite pages, request lifecycle and optimistic reconciliation | Explicit race/rollback handling; no blanket mutation invalidation |
| Zustand | Small session store and atomic price selectors | Separate ownership required; no duplicated Query/URL state |
| Vitest + React Testing Library | Deterministic behavior tests, fake time and render instrumentation | jsdom cannot prove layout/browser behavior; Chrome checks supplement it |
| Husky | Production build gate before every push | Adds push time; local hooks do not replace CI/manual gates |

## Architecture & Scalability

```mermaid
flowchart TD
  App["src/app/<br/>routes, providers, composition"]
  Explore["src/features/explore/<br/>feed, interactions, live prices"]
  Search["src/features/search/<br/>drafts, filters, URL sync"]
  UI["src/shared/ui/<br/>tokens and accessible primitives"]
  Data["src/data/<br/>domain types and service contracts"]
  Mock["src/data/mock/<br/>repository and event-stream adapters"]

  App --> Explore
  App --> Search
  App -->|selects adapters| Mock
  Explore --> UI
  Search --> UI
  Explore -->|ExploreRepository / PriceStreamClient| Data
  Search -->|public category types| Data
  Mock -->|implements| Data
```

App composes features through public exports. Shared UI imports no app/feature code; data imports no React/routing. UI consumes contracts, never seeds or transport internals.

[`ExploreRepository`](src/data/contracts/explore-repository.ts) defines paginated search/filter retrieval, `AbortSignal` and authoritative mutations. [`PriceStreamClient`](src/data/contracts/price-stream-client.ts) defines subscriptions, connect/retry/disposal. Implement HTTP/WebSocket adapters preserving these contracts and cancellation/error/lifecycle semantics, then select them in [`explore-client.tsx`](src/app/explore-client.tsx); UI components stay unchanged.

AI Shopping Chat, Product Detail, Creator Profile, Live Shopping and Seller Dashboard can plug in as sibling features and app-composed routes, reusing shared primitives/domain contracts without importing Explore internals. They remain outside scope.

[`PROJECT_MAP.md`](PROJECT_MAP.md) lists all implemented and planned paths. [`AGENTS.md`](AGENTS.md) and the [constitution](.specify/memory/constitution.md) govern architecture and quality. Canonical feature specs/plans/tasks live in [`specs/`](specs/); detailed decisions and evidence live in [`docs/`](docs/README.md).

## State Management Strategy

| State | Owner and rules |
| --- | --- |
| **Server state** | TanStack Query: infinite pages, products/creators, filtered results, requests/errors and optimistic patches. Keys include search/category. |
| **Shareable client criteria** | URL `q`/`category`: canonical filters, direct links and Back/Forward. Typing commits after 300ms; never duplicated in Zustand. |
| **Real-time state** | Session-scoped Zustand: normalized live entries and status. Prices select one product; header selects status. |
| **Theme preference** | Separate shared UI Zustand store: light/dark, persisted under `ino-theme`. Only the toggle subscribes; no Query, URL or price-store updates. |
| **Local component state** | Input drafts, media failure, focus/error presentation and each price cue/timer. |

Like/Save cancel conflicting reads, patch immutably, reconcile authoritative results and roll back affected fields only. One pending operation per content/action prevents repeated-toggle races; independent actions remain usable. The coordinator holds locks/revisions, not entities. Reads can briefly wait for pending mutations.

Criteria changes reset pagination, including cached revisits. Abort propagation, query keys and revision guards reject obsolete responses even when cancellation is ignored. URL edits replace history without forced scrolling; Back/Forward cancels pending drafts.

## Mock Data & Reproducible Failures

Frozen seeds contain **36 posts / 30 products / 8 creators**, five categories and three stock states. Pagination requests 20 then 16, preserves publication/ID ordering, deduplicates content IDs and exposes an end state. Criteria-bound cursors prevent mixed pages. ProductCard shows every required field.

Prices use integer **USD cents** (`6800` → `$68.00 USD`); timestamps use UTC ISO milliseconds. Search matches captions, creator names and product titles, combined with category while retaining all linked products.

Factories and controls are available to composition/tests through [`src/data/mock/`](src/data/mock/index.ts):

| Control | Reproducible scenario |
| --- | --- |
| `setLatency` / `setLatencySequence` | Delayed and out-of-order reads |
| `failNext` / `failOnCall` | Feed errors and Like/Save rollback, optionally scoped to a content ID |
| `simulateDisconnect` / `setConnectionOutcomes` | A dropped stream, retry recovery or exhaustion; use explicit outcomes because the mock defaults to success after the supplied sequence |
| `emitPrice` | Deterministic product/value/timestamp delivery while connected |
| `reset` / `dispose` | Restore mock state or terminally release owned resources |

Failure fixtures need no production debug panel. See [service contracts](specs/001-data-layer-and-mock-api/contracts/data-services.md) and [validation scenarios](specs/004-realtime-price-stream/quickstart.md).

## Real-Time Prices & Render Isolation

One mock event-emitter producer updates a product every **2 seconds**. Explore owns one price and one status registration. States are `connected`/`reconnecting`/`disconnected`; retry delays are **1/2/4 seconds** (elapsed 1/3/7). Three failures stop recovery until manual Retry; last prices remain visible.

The [price store](src/features/explore/price-store.ts) normalizes read state by product ID; actions are omitted here:

```ts
type LivePriceEntry = {
  price: number;          // integer USD cents
  previousPrice?: number;
  updatedAt: number;      // epoch milliseconds parsed from event timestamp
};
type PriceSnapshot = {
  prices: Readonly<Record<string, LivePriceEntry | undefined>>;
  connectionStatus: "connected" | "reconnecting" | "disconnected";
};
```

`ProductPrice` calls `useProductLivePrice(productId)` to select one immutable entry; the header selects status. Updates replace only the changed entry; equal timestamps use first-accepted-wins. Invalid/duplicate/older events preserve the root with **zero store notifications**. Newer equal-price events advance freshness. Accepted root updates may notify raw listeners; selector equality enforces **zero unrelated component re-renders**.

Events never rewrite Query data or render cards/lists. Seed/Query prices remain fallbacks. Changes show a reserved-space text/arrow cue for one second; unchanged-price events preserve its original expiry without clearing/restarting it. Feedback requires neither motion nor color recognition.

Cleanup guards obsolete callbacks, unsubscribes and reversibly disconnects; the app owns terminal disposal. Unmount clears producer/reconnect/feedback timers. Strict Mode leaves one active stream; criteria/pagination/card changes never restart it. Fresh sessions reset state; reconnects retain prices/ordering.

[Concrete render/reference evidence](docs/performance/price-render-isolation.md) instruments real boundaries under development Strict Mode:

| Boundary | Price A event | Cue expiry | Status change |
| --- | ---: | ---: | ---: |
| Matching A price displays | 3 | 2 | 0 |
| Unrelated price displays, every ProductCard/FeedItem and FeedList | **0** | **0** | **0** |
| Header status | 0 | 0 | 2 |

Tests also prove unchanged Query/entry references, **zero extra reads**, and a working parent-render positive control. Counts describe development function renders, not production commits or timing benchmarks.

### Optimizations with a specific purpose

| Technique | Concrete boundary or cost |
| --- | --- |
| `React.memo` on FeedItem | Stable entity/product props skip unrelated articles during optimistic cache patches |
| `useMemo` | Stabilizes feed-key subscriptions, unaffected row/product projections and price-context handles |
| `useCallback` | Stable action, observer and history/draft callbacks avoid subscription churn |
| Lazy media | Images load lazily with reserved dimensions/fallbacks; video uses `preload="none"`. Next Image is unoptimized for remote fixtures. |
| Cancellation/guards | Abort obsolete reads, reject late results, prevent duplicate pages and retain content on continuation errors |

Window virtualization bounds mounted cards during long scrolling; Query pages remain cached. No blanket card/primitive memoization is used. See [interaction](docs/performance/explore-reference-stability.md) and [data-reference](docs/performance/data-reference-stability.md) evidence.

### Windowed Explore feed

The feed uses dynamically measured browser-window virtualization with fixed even/odd desktop columns and a single mobile sequence. A 20px gutter gives each desktop column `(listWidth - 20) / 2` width. Finite overscan, stable content keys and one reading-anchor correction owner keep append/height changes predictable. Pagination controls stay after the full virtual extent; criteria resets retain existing URL behavior.

With 400–1200px fixture heights, full 36/360-card traversals peaked at **8 mounted cards on 390×844 mobile** and **16 on 1280×800 desktop**, below the 24-card target. One focused offscreen card may remain mounted. Chrome covers actual scrolling, parity, height changes and keyboard handoff. Price/action isolation tests also run with real measured windowing; unchanged cache/entry references and zero unrelated render deltas remain enforced.

SSR/initial hydration and unavailable measurements retain a responsive nonvirtualized fallback. Action failures now live in a session-owned, key-scoped Zustand feedback store so recycling cannot lose retry feedback; locks and Query patches keep their existing owners. Stream lifetime remains independent of cards. See [design and measured evidence](docs/performance/feed-virtualization.md) and [implementation tasks](specs/006-virtualized-feed/tasks.md).

## Testing & Verification

### Offline-Aware UX & PWA

[Feature specification](specs/005-offline-and-pwa/spec.md) and
[plan](specs/005-offline-and-pwa/plan.md) describe the acceptance and ownership.
`src/app/manifest.ts` generates `/manifest.webmanifest`, with SVG and 192/512px
PNG icons, a standalone start URL, and design-token colors. Root metadata adds
the 180px Apple icon and light/dark viewport theme colors. Installation depends
on browser support; serve over HTTPS or localhost. No install prompt is forced.

`useOnlineStatus` reads the browser's native connectivity hint through
`useSyncExternalStore`. SSR and initial hydration use the same online snapshot,
then React synchronizes to `navigator.onLine`. Window listeners belong to each
small subscriber and are removed on unmount. Connectivity adds no Zustand,
Query, or URL state. The Explore banner announces offline content retention and
shows a three-second “Back online” confirmation; dismissal work is cleaned up.

Like/Save and their retries are disabled offline, with a synchronous guard before
acquiring mutation locks or patching Query. Manual/observer pagination and feed
retry are guarded too. No writes are queued. Already-started mutations retain
their existing success/rollback semantics. The stream binding disconnects offline
(cancelling reconnect work), retains the last price map, and retries on online.
Bounded recovery and explicit retry after exhaustion remain unchanged. The price
status displays disconnected while offline; retained prices are not labeled live.
Connectivity listeners are removed on stream release. Existing per-product
selectors stay unchanged: the extended actual-boundary render test proves **zero
ProductCard/FeedItem renders** during offline/online transitions and unchanged
price-map and Query references. Existing price-event isolation checks still pass.

The framework-free `public/sw.js` registers only in production with browser
support. Registration failure leaves the normal app usable. Versioned cache
`ino-shell-v1` precaches the independent offline document and icons. Navigations
go to the network first, falling back on network failure/server 5xx to
`public/offline.html`. HTML and RSC payloads are never stored. Production hashed
Next chunks (including this installed version's base-36 Turbopack names) and
local shell assets use cache first. API, remote media, image optimization,
non-GET, RSC/prefetch and HMR/development requests bypass the cache. Cache writes
are best effort. Worker responses use no-store headers; activation waits for the
browser's normal lifecycle and deletes only old `ino-shell-*` caches. Bump that
cache version when changing deployed shell assets; no forced reload/update UI.

Loaded discoveries remain usable in their open tab. An offline reload/new
session shows the static fallback with a retry link; feed data and remote media
are not persisted. Search can still navigate among already cached Query results,
while uncached requests follow Query's existing network lifecycle. A first visit
without an installed worker still requires a network connection.

To inspect production behavior: run `npm run build`, then `npm run start`; open
localhost, wait for worker activation, and reload once to control the tab. In
DevTools Application, inspect Manifest/Service Workers/Cache Storage, toggle
Network Offline, verify disabled controls and then reload to the fallback.
Return online and use “Try Explore again”. Development never registers a worker.
Use a fresh browser context or unregister an older production worker when
switching the same origin back to development.

Offline/PWA checks on **2026-12-07**, branch `feat/offline-and-pwa`:

| Check | Actual outcome |
| --- | --- |
| `npm run typecheck` | Passed |
| `npm run lint` | Passed, zero warnings |
| `npm test` | Passed, 203 tests / 38 files in 35.81s |
| `npm run build` | Passed |
| `PLAYWRIGHT_CHANNEL=chrome` then `npm run test:e2e` | Passed, 16 desktop/mobile tests in 31.2s |
| Additional production Chrome smoke, `npm run start` on port 3100 | Passed: worker controls page, 14 shell/static assets cached, offline reload fallback, online retry recovery, zero page errors |
| Source constraints and diff review | Passed: source files below 200 lines, no explicit `any` types or lint-disable directives, `git diff --check` clean |

New deterministic coverage exercises hook hydration, events/listener removal,
banner timing, action/pagination guards, stream pause/recovery/backoff cleanup,
metadata/icon dimensions, registration guards/failure, worker cache lifecycle,
fallback and excluded request types. The initial production smoke exposed an
overly narrow hexadecimal chunk rule; installed Next emits base-36 names. The
corrected rule has a regression test and passed the repeated production smoke.
All checks here were agent-run; no independent human review is claimed.

### Testing Strategy: browser acceptance

The optional [Playwright suite](e2e/explore.spec.ts) runs six core journeys plus
two [offline/PWA journeys](e2e/offline.spec.ts) in each
Chromium project: desktop **1280x800** and mobile **390x844**, with touch/mobile
emulation in the latter. It verifies 20+16 pagination without duplicate IDs,
ProductCard details, optimistic Like/Save count/style changes while requests
remain pending, combined search/category URLs surviving reload, centered empty
results and reset, changing live currency values with retained feed DOM nodes,
dark-mode reload persistence and horizontal overflow before/after pagination.

Each fresh browser context captures all console errors and uncaught page errors,
including hydration failures, and fails on them. Local image responses replace
third-party fixture CDN downloads; the real app repository, search, mutation and
price-stream implementations still run. CDN availability and video playback
are outside these journeys. Browser clocks flush Query notifications before the
300ms mutation response, and advance price timers without fixed sleeps.
The existing Vitest suite remains the deterministic proof of rollback, races,
reconnect cleanup and render isolation; retained browser nodes alone do not
measure React renders. `vitest.config.ts` explicitly excludes `e2e/**`.

Run `npm run test:e2e:ui` to inspect journeys. Failed tests retain traces and
screenshots under `test-results/`; the HTML report is in `playwright-report/`
(`npx playwright show-report`). Both directories are ignored by Git and ESLint.
Configuration follows the installed Next.js Playwright guide and
[Playwright configuration](https://playwright.dev/docs/test-configuration).

E2E delivery verification on **2026-12-07**, branch `test/playwright-e2e`:

| Command | Actual outcome |
| --- | --- |
| `npm run typecheck` | Passed |
| `npm run lint` | Passed, zero warnings |
| `npm test` | Passed, 188 tests / 32 files |
| `npm run build` | Passed |
| `npm run test:e2e` with `PLAYWRIGHT_CHANNEL=chrome` | Passed, 12 tests in 22.4s; zero console/page errors |

`npx playwright install chromium` failed with regional HTTP 403; the run used
installed Google Chrome through the documented channel override. Bundled
Chromium was not executed here. Initial test development exposed a stale reused
dev server, an incorrect expected search count and clock scheduling assumptions;
these were resolved before the passing run. Next's existing development LCP
warnings remain informational. No source application behavior was changed.

### Unit and integration coverage

**188 automated tests across 32 files** cover:

| Area | Behavior verified |
| --- | --- |
| Data layer | Seed/reference integrity, filtering/order/cursors, aborts, deterministic failures, authoritative mutations and stream controls |
| Feed | 20+16 pagination, overlap/deduplication, cursor cycles, observer/manual guards, skeleton/empty/error/retry/end states and retained content |
| Like/Save | Immediate state/count changes, success/reconciliation, failure rollback, repeated/concurrent actions and stale-read/cache races |
| Search/URL | 300ms debounce, all matching fields/categories, combined filters, empty recovery, direct links/history, draft/navigation races and ignored-cancellation responses |
| Live prices | Matching/repeated/hidden products, zero unrelated renders, reference stability, cue preservation/expiry, recovery/exhaustion/retry, provider independence and listener/timer/stale-callback cleanup |
| Accessibility | Labels, ARIA/toggle state, test IDs, real disabled behavior/cursors, media alternatives and retry/end/reset focus handoff |
| Dark mode | Pre-paint script, system/persisted precedence, invalid/blocked storage, both toggles, persistence, system/storage changes, Strict Mode cleanup, hydration and zero unrelated renders |

Fake timers and controlled promises/events exercise timing-sensitive behavior. Run the core performance proof directly:

```sh
npm test -- tests/integration/price-render-isolation.test.tsx --reporter=verbose
npm test -- tests/integration/price-lifecycle.test.tsx tests/unit/explore/price-feedback.test.tsx
```

The recorded feature baseline passed on **2026-12-07** for application tree `4194011`: `npm run typecheck`, `npm run lint`, `npm test`, `npm run build`. Source files stay below 200 physical lines, with no explicit `any` or `eslint-disable`. [Commit gates](docs/git-workflow.md) require diff review/typecheck/lint/tests; Husky builds before push.

**Verification:** typecheck, lint and production build passed during documentation preparation. Earlier uncapped test runs encountered 3 and 4 integration timing failures; a two-worker run passed. Vitest now configures `maxWorkers: 2`, and plain `npm test` passed **176/176 tests, 29/29 files** in 30.20 seconds. No application code, test assertions or timeouts changed.

Recorded Chrome/CDP checks at **320px/1280px** verified no overflow/price-induced layout shifts, 44px buttons, reduced motion, keyboard focus and reconnect, with zero uncaught exceptions. Temporary browser-only failure injection added no shipped debug controls.

## Demo & Screenshots

Dark Mode uses the Sun/Moon button beside live-price status. The inline head script
sets `html.dark` before paint; valid localStorage preferences override the OS.
Until a choice is saved, OS changes update the theme. A blocked storage API keeps
switching usable in memory; reload falls back to the OS. CSS tokens style solid
cards/inputs and the blurred sticky toolbar. No feed or price-store updates occur.
See [theme design and verification](docs/performance/dark-mode.md).

Dark-mode delivery: `npm run typecheck`, `npm run lint`, `npm test` (188 tests,
32 files), and `npm run build` passed. Chrome checked both requested viewports,
keyboard toggling, persistence/reload, overflow and hydration console errors.
The 24 semantic text/background pairs measured at least **5.72:1** in both themes.

UI polish captures and preserved originals are in [screen-shots/](screen-shots/README.md); browser-check evidence is linked above.

| Asset | Placeholder |
| --- | --- |
| Desktop screenshot | [Desktop feed](screen-shots/01-desktop-feed.png) |
| Mobile screenshot | [Mobile feed (390px)](screen-shots/03-mobile-feed.png) |
| Dark desktop (1440x900) | [Dark desktop](screen-shots/07-desktop-dark-mode.png) |
| Dark mobile (375x812) | [Dark mobile](screen-shots/08-mobile-dark-mode.png) |
| Short demo GIF/video | _Show search/filter, optimistic Like/Save and disconnect → retry → recovery._ |

## Known Limitations & Next Improvements

- **Mock transport:** add HTTP/WebSocket adapters with authentication, error mapping and observability. Checkout, persistence and future commerce features remain outside scope.
- **Test concurrency:** Vitest defaults to two workers to reduce timing contention. Keep fixtures deterministic and profile CI capacity before increasing concurrency.
- **Virtualization:** implemented and measured at 36/360 cards; it bounds DOM work, not cached Query pages or geometry metadata. Missing measurement support uses a readable unwindowed fallback; one focused card may be retained. Initial activation can remount fallback cards, and local video playback/expired price cues do not persist across recycling.
- **Playwright E2E:** Chromium desktop/mobile journeys are included; cross-browser coverage, video playback and browser-level failure injection remain future extensions. Vitest covers deterministic failure/lifecycle cases.
- **Offline persistence:** loaded feed data stays in memory; offline launches show a static fallback. Persistent feed/media caches and queued writes remain outside scope. Connectivity uses the browser's network hint; an unreachable backend while online follows existing error/retry behavior.
- **Media/audits:** configure production CDN/image optimization. No screen-reader audit, timing benchmark, clean-clone validation or coverage percentage is claimed.

## AI Usage & Engineering Ownership

**Codex + Spec Kit** assisted scaffolding, spec-to-plan/task decomposition, implementation, tests and documentation. Codex sessions inspected decisions, diffs, render boundaries and edge cases against [`AGENTS.md`](AGENTS.md) (the actual filename) and the [constitution](.specify/memory/constitution.md): files below 200 lines, strict types, test IDs, accessibility and state ownership.

Recorded verification was agent-run: automated checks, browser interactions and screenshot inspection. Independent manual human review has not been recorded and remains the maintainer's responsibility before submission. Specs, tests and measurements make generated work traceable; no unperformed review/verification is implied.

Codex also prepared the Playwright configuration, browser fixtures/journeys,
Spec Kit acceptance extension and E2E documentation. No human browser review
or commit is implied by these additions.

### Virtualized-feed verification (2026-12-08)

On `feat/virtualized-feed`, working-tree implementation based on `1a96bb9`:

| Command/check | Outcome |
| --- | --- |
| `npm run typecheck` | Passed |
| `npm run lint` | Passed |
| `npm run test` | Passed, 228 tests / 47 files in 68.97s |
| `PLAYWRIGHT_CHANNEL=chrome` then `npm run test:e2e` | Passed, 20 tests in 38.7s; all 16 existing journeys retained |
| `npm run build` | Passed, optimized production routes generated |
| Production Chrome, `npm run start -- --port 3100` | Both viewports passed worker/offline/recovery and responsive no-measurement fallback checks; zero runtime/hydration errors |
| Source hygiene | All `src/` files below 200 physical lines; no explicit any types or lint suppression comments |

Earlier counts in this README describe their historical milestones. [Current evidence](docs/performance/feed-virtualization.md) and [validation record](specs/006-virtualized-feed/quickstart.md) distinguish measured-path tests from safe fallback coverage. Codex performed implementation, review and agent-run checks; no independent human review is claimed.