# Implementation Plan: 02 — Explore Feed and UI

**Branch**: `feat/explore-feed-and-ui` | **Date**: 2026-12-06 | **Spec**: [spec.md](spec.md)

**Input**: `specs/002-explore-feed-and-ui/spec.md`

## Summary

Build accessible shared primitives and a mobile-first Explore experience over the existing ExploreRepository. TanStack Query owns infinite pages and field-scoped optimistic updates. Preserve unchanged entity/page references and memoize only the feed-item boundary proven necessary by render tests. A small price component displays fallback prices now and accepts the future per-product subscription without restructuring ProductCard.

## Technical Context

**Language/Version**: Existing strict TypeScript ^5.9.3 and React ^19.3.1, versions declared in package.json; package-lock.json is authoritative for installation.

**Primary Dependencies**: Existing Next.js App Router ^16.5.0, Tailwind ^4.3.5, TanStack Query ^5.108.6. Zustand remains available for later shared UI/live-price state; no store is needed for this milestone. No new runtime dependency.

**Storage**: QueryClient cache plus existing isolated in-memory repository. Local feedback/media state; no persistence or duplicated entity store.

**Testing**: Vitest ^4.1.12, React Testing Library, jsdom, controlled promises, fake timers, scripted IntersectionObserver. Existing 84 tests remain enabled; new test counts are not yet known.

**Target Platform**: Responsive browser UI at 320px and 1280px reference widths, mouse/touch/keyboard; Node ^20.19.0 or >=22.12.0 for tooling.

**Project Type**: Layered frontend application; no new API server.

**Performance Goals**: Default 20+16 traversal without duplicates; one in-flight request per cursor; zero unrelated item renders on Like/Save; unchanged objects/pages keep identity; lazy images.

**Constraints**: 199 physical lines per source component; no explicit any types or lint suppression comments; stable entity-based test IDs, semantic controls, explicit pointer/disabled cursors, readable contrast and focus. Overall assessment window remains 10 hours; no additional time budget is assumed.

**Scale/Scope**: One simulated visitor, 36 content items, 30 products, 8 creators; primitives, feed, ProductCard, optimistic actions. Search/URL controls and application live prices remain later milestones.

## Constitution Check

*Pre-research gate: PASS. Post-design gate: PASS. No exceptions or unresolved clarifications.*

| Principle | Design and verification |
| --- | --- |
| I. Layering/contracts | App selects concrete mock; Explore accepts public repository/types; shared UI imports neither app nor feature; no data-layer changes. Public feature entry point avoids feature-internal imports. |
| II. Small, typed, accessible | Focused component/hook files below; existing ESLint enforces 199 lines and prohibited constructs. Required test IDs, keyboard/ARIA, media alternatives, labels, focus, cursor and disabled behavior verified with RTL plus browser inspection. |
| III. One state owner | Query owns pages/entities/optimistic patches; criteria are explicit committed inputs ready for future URL composition; local item action feedback; no duplicate Zustand entity or filter state. |
| IV. Isolation/lifecycle | Immutable field patches, per-item/action guard, cancellation and revision-protected reads, targeted memo boundary, observer cleanup under Strict Mode. Price display is isolated; full live stream/store remains deferred. |
| V. Verifiable delivery | Requirement mapping and deterministic validation below; evidence in docs/performance. Review tracked/new/staged diffs; typecheck/lint/test before commits; build before delivery/push. No claims that planned behavior is implemented. |

## Project Structure

### Documentation (this feature)

```text
specs/002-explore-feed-and-ui/
  spec.md
  checklists/requirements.md
  plan.md
  research.md
  data-model.md
  contracts/ui-and-cache.md
  quickstart.md
  tasks.md                     # Implementation tasks and verified status
```

### Source Code (repository root)

Paths below are implemented for this feature; existing files are marked as modifications.

```text
src/app/
  page.tsx                     # Modify: compose Explore experience
  providers.tsx                # Modify only if composition requires it
  explore-client.tsx           # Client boundary; choose mock, own lifecycle
  globals.css                  # Modify: import shared tokens and base styling
src/shared/ui/
  index.ts
  tokens.css
  button.tsx
  input.tsx
  badge.tsx
  spinner.tsx
  skeleton.tsx
  media.tsx                    # Lazy image/fallback, usable by feature components
src/features/explore/
  index.ts                     # Public ExploreFeed and criteria/dependency types
  explore-feed.tsx              # Query lifecycle and state composition
  feed-list.tsx                 # Ordered, deduplicated item mapping
  feed-item.tsx                 # Memoized stable entity/product props boundary
  content-media.tsx             # Image/video semantics and alternatives
  product-card.tsx
  product-price.tsx             # Smallest future live subscriber boundary
  content-actions.tsx           # Independent Like and Save controls
  feed-status.tsx               # Skeleton, empty, retry, continuation/end states
  use-explore-feed.ts
  use-load-more.ts              # Observer plus shared manual request guard
  use-feed-focus.ts             # Focus intent and post-success handoff
  use-content-action.ts
  action-transaction.ts         # Cache cancellation, snapshots and settlement
  feed-cache.ts                 # Pure immutable action patches and projection
  interaction-coordinator.ts   # Per-session locks/revision, no entity state
  types.ts
 tests/unit/ui/primitives.test.tsx
 tests/unit/ui/media.test.tsx
 tests/unit/explore/product-card.test.tsx
 tests/unit/explore/feed-cache.test.ts
 tests/unit/explore/interaction-coordinator.test.ts
 tests/integration/explore-feed.test.tsx
 tests/integration/explore-interactions.test.tsx
 tests/integration/explore-stability.test.tsx
 tests/helpers/explore-driver.tsx
 tests/helpers/intersection-observer.ts
 docs/performance/explore-reference-stability.md
```

**Structure Decision**: Keep product components inside Explore, reusable presentation in shared UI, repository composition in app, and tests under existing unit/integration conventions. Extract further focused helpers if approaching the cap; do not compress formatting. PROJECT_MAP.md records planned directories now and concrete paths as introduced.

## Phase 0 — Research decisions

[research.md](research.md) records repository review and official Query guidance. Resolve all decisions before tasks: criteria-keyed infinite pages, cursor-level deduplication, field-scoped cache patches, guarded concurrency, stale-read handling, stable item props, and Strict Mode safe lifecycle.

## Phase 1 — Design and integration boundaries

### Composition and state

ExploreFeed accepts a stable repository, committed criteria, and a session-scoped interaction coordinator through an explicit public dependency contract. The app creates a fresh inert repository/coordinator in effect setup and exposes it through a readiness boundary; no requests/timers start during rendering. Cleanup disposes that session, and Strict Mode replay creates a fresh usable session. Tests must prove replay leaves an active instance and final unmount aborts work. Do not reuse a disposed object after effect replay. Tests inject scripted repositories; concrete controls stay at the composition boundary.

Query key is `['explore', 'feed', normalizedQuery, categoryOrNull]`. Normalize query by trimming/lowercasing to match the existing repository. Default committed inputs are empty query/null category; do not read/write the URL yet. `initialPageParam: null`, `limit: 20`, returned `nextCursor` drives `getNextPageParam`, and null ends pagination. Forward the query signal and check abortion before returning. Disable automatic query/mutation retries for deterministic explicit error recovery; authoritative mutations are never retried automatically.

### Pagination and presentation

Flatten page items into first-seen ID order, resolve product references from returned page maps, and reuse product object identities; never allocate product arrays inline on every list render. A query-data-keyed projection memo may reuse unchanged per-item product lists, or pass stable product entities through dedicated linked-product children. Keep this identity boundary explicit and test it.

A single guarded load function serves both observer and button. Check terminal/loading/error state and synchronously reserve the cursor before fetching (`cancelRefetch: false` as an additional defense); release in finally. At most one active in-flight request is allowed per cursor; cancelled Strict Mode attempts may restart, but only one accepted response is committed without duplicate items. Observer effects disconnect on cleanup; error pauses automatic continuation until explicit retry. After duplicate-only pages, preserve the manual action and continue when requested. Repeated/non-advancing malformed cursors stop automatic requests and expose recoverable error rather than spin.

Use a semantic list of articles, heading hierarchy, creator/avatar, UTC publication timestamp presented consistently, caption, image/video media, and visually inset product cards. One column on mobile, two columns where space permits; constrain overflowing text and intrinsic media width. Native video controls receive stable test identity and meaningful accessible naming; no autoplay. Media fallback retains alternatives and product metadata. Load more remains visible whenever more results exist; disabled states truly disable actions. When a focused Retry succeeds, move focus to the feed container with tabIndex -1; when focused Load more reaches the end, focus the terminal role=status message with tabIndex -1. Preserve focus intent across pending disabled states and test these transitions, including action-error retry.

### Optimistic transactions and races

Acquire a synchronous lock keyed by content ID/action before any await, guarding even same-tick duplicate calls. Query cancellation, prior-field capture and optimistic patch occur before the repository toggle. Snapshot only the selected flag/count per matching cached occurrence. `setQueriesData` touches matching Explore feed caches immutably, replacing only changed items/pages/data containers and preserving pageParams, products, creators and all untouched references. On success use only the selected authoritative action fields; on failure restore only selected prior fields. Result/action identity must match the request. Release locks in finally after reconciliation/rollback. Like and Save on the same item remain independent.

A coordinator scoped to the QueryClient/repository pair stores locks, a monotonically increasing mutation revision and abortable idle waiters, never entities or counts. Each query read waits until no mutations are pending, captures revision, calls the repository with signal, then rechecks signal/revision. If any mutation began or settled during the read, discard that response and repeat after idle with the same cursor. This also handles newly requested pages during pending actions and replacement transports that ignore cancellation. Cancellation rejects/cleans waiting work; disposal releases waiters. A second mutation can cancel an active initial query already waiting for idle: remember current active initial/refetch query intent and resume each cancelled key exactly once after final unlock, without restarting inactive criteria. Cancelled continuation preserves an enabled Load more action for the same cursor. Test this liveness case alongside cancellation. Loaded content stays usable while new reads briefly wait. This favors correctness over concurrent new-page throughput at this small scale; no mutation journal/duplicate server store is introduced. Test mutation-during-read, read-during-mutation, post-success stale read, and cancellation-ignoring substitutes. Do not blanket-invalidate on each settlement, which can race independent pending actions.

Pending and error UI belongs to each content/action; when multiple mounted consumers show that action, derive busy state from the shared action coordinator/mutation lifecycle and observe only that key. No full mutation-state or lock-map subscription in every item. Unmounted actions settle cache transactions and release guards but cannot set component-local feedback. An explicit retry starts a new toggle only after rollback and release.

### Identity, price, and accessibility

Memoize FeedItem because Query container changes must not render items whose content/products/dependencies did not change. Stable dependencies and immutable patches are prerequisites. Do not pass feed-wide loading/mutation objects or inline callbacks through that boundary. Keep action hooks within the affected subtree; memoize projections/callbacks only for these documented boundaries. No blanket ProductCard/primitive memoization.

ProductPrice accepts productId, fallback integer price and currency. It renders USD in en-US two-decimal format with explicit currency code, independently of other card fields. Later it alone selects that product's live price; this plan does not create a price store/subscription. Stock Badge maps the three typed statuses to text and semantic colors.

[contracts/ui-and-cache.md](contracts/ui-and-cache.md) defines stable test IDs, primitive and feature contracts. Design tokens use shared CSS variables exposed through Tailwind v4 theme mappings: neutral surfaces/text/border, accent/focus, success/warning/unavailable, type scale, spacing and radii. Validate contrast, focus visibility and 44px action targets in the browser. Primitive tests check semantics/styles; jsdom does not prove rendered contrast or responsive layout.

## Verification and requirement traceability

| Requirements / outcomes | Planned evidence |
| --- | --- |
| FR-001–003, SC-003 | Primitive tests: labels, focus, test IDs, status text, disabled clicks, cursor classes, pressed state. Browser at 320/1280px: overflow, contrast, focus and touch targets. |
| FR-004–006, SC-001/005 | Controlled 20+16 pages, overlap/duplicate-only/empty terminal pages, unsupported observer, simultaneous triggers, retries, retained loaded content, end state and cleanup. |
| FR-007–008, SC-002 | Product fields including ID/currency, all badges, repeated product IDs, 6800 -> $68.00 USD, zero values and failed-media fallback; price child seam reviewed, live tests deferred. |
| FR-009–010, SC-004 | Both actions: success, inverse, rollback, exact count, repeated same-tick activation, same-item independent actions, cross-item concurrency, both settle orders, matching cached criteria, failure feedback/retry. |
| FR-011, SC-006 | After Strict Mode baseline settles, compare render deltas and object references on optimism/success/rollback. Unrelated item delta must be zero; untouched page/product/creator references remain equal. Record actual counts and memoization rationale. |
| FR-012–013, SC-006 | Rerender criteria while controlled reads race; ignored abort signal; pending/read revision races; unmount cleans observer/waiters and prevents late UI feedback. Existing data suites remain intact. |

Run `npm run typecheck`, `npm run lint`, `npm run test`, and `npm run build` at implementation delivery, plus physical-line/prohibited-construct scans. Update README and performance evidence with actual commands/counts; implementation tests above are planned, not current results. Playwright remains optional and unimplemented. Current planning preparation passed typecheck/lint and 84 existing tests before the spec commit.

## Complexity Tracking

No constitution violations. The narrow session coordinator is justified by same-tick mutation guards and read/mutation race protection; it stores synchronization metadata only. New reads may wait for pending actions; loaded content and independent mutations remain usable. Avoid generic event buses, persistence, additional state stores, or speculative shopping features.

## UI polish implementation
Keep existing hooks, Query transactions, Zustand selectors and memo boundaries intact. Change presentation in existing components; add a shared decorative SVG icon primitive. Enhance the native category select with semantic pressed buttons using the existing onCategory callback. Keep connected retry visually hidden but accessible and disabled. Use a generated SVG video poster and local playback overlay state. Verify existing timing/render suites and focused presentation assertions, then capture desktop/mobile/search/empty/action screenshots.

## Desktop masonry implementation
Use a hydration-safe useSyncExternalStore media-query subscription in FeedList. The server/mobile snapshot is a sequential stack; desktop renders two flex columns with even/odd indices and stable entity keys. Breakpoint changes may remount cards once as their structural parent changes; appending pages never changes existing parents. Keep FeedItem memo and data dependencies unchanged. Test parity, DOM identity on append, mobile sequence, and media-query cleanup; retain all existing render/race checks. Refresh the full desktop feed and interactions captures with browser geometry checks for 20px vertical gaps.
# Dark mode implementation extension

Constitution review: layered architecture, source line cap, typed/accessible
controls, single state owners and price isolation remain applicable unchanged.
Use a shared UI ThemeProvider with a stable, dedicated vanilla Zustand store;
only useTheme consumers subscribe. App providers compose it outside Query.
Theme changes update the HTML class and localStorage, never Query, URL, or live
prices. A static, synchronous inline script in the root layout resolves storage
then matchMedia before paint; suppress only the intentional HTML class mismatch.
Server and first client toggle markup match, with a light server snapshot.
Provider effects resolve the preference, subscribe to system/storage changes,
and remove listeners on cleanup. Keep preference in memory if persistence fails.
Theme-aware semantic variables supply surfaces, foregrounds, focus, badges and
action colors; Tailwind's class-based dark variant supplies the Sun/Moon display.
Test initial script and provider precedence, invalid/blocked storage, toggle/DOM
persistence, hydration and Strict Mode cleanup. Extend real-boundary render probes
to prove theme toggles retain Query/store references and produce zero feed/card/
price/status renders. Run all four delivery gates, contrast checks and production
browser inspection before marking tasks complete.

# Browser acceptance implementation extension

Constitution reviewed: preserve all application state owners and architecture.
Keep Playwright in root e2e/ with explicit Vitest exclusion; use the existing
data-testid and semantic role contracts. Configure an automatically managed dev
server, isolated browser contexts, two Chromium viewports and failure artifacts.
Use a shared browser-error fixture and local image responses to remove external
CDN availability from functional checks. No application services are substituted.
Control browser time for pending optimistic mutations; assert disabled state,
field counts and computed active styles before advancing the mock latency.
Compare actual currency values for stream events and retain feed DOM handles to
reject replacement/navigation. Existing Vitest tests prove render isolation.
Document Chromium installation, commands, limitations and actual validation.
