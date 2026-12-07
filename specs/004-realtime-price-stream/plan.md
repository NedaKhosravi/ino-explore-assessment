# Implementation Plan: 04 — Real-Time Prices and Render Isolation

**Branch**: `feat/realtime-price-stream` | **Date**: 2026-12-07 | **Spec**: [spec.md](spec.md)

**Input**: `specs/004-realtime-price-stream/spec.md`

## Summary

Integrate the existing PriceStreamClient through a single Explore boundary. Use a session-scoped vanilla Zustand store passed by stable context; ProductPrice selects one product entry and LivePriceStatus selects only connection status. Keep Query data untouched. Reuse adapter-owned backoff and separate reversible effect cleanup from terminal app-session disposal. Prove rendering and references with deterministic tests before recording performance claims.

## Technical Context

**Language/Version**: Existing strict TypeScript 5.9.3, React 19.3.1, Next.js App Router 16.5.0; Node ^20.19.0 or >=22.12.0.

**Primary Dependencies**: Zustand 5.1.0 vanilla createStore/useStore, existing TanStack Query 5.108.6, Tailwind CSS 4.3.5, shared Badge/Button, public PriceStreamClient. No upgrades or new dependencies.

**Storage**: In-memory session-scoped normalized prices and connection status. Query continues owning server data/optimistic actions; URL owns committed criteria; drafts and feedback timers remain local. No persistence.

**Testing**: Vitest 4.1.12, RTL/jsdom, fake timers, controlled event/status callbacks, real mock recovery controls, actual boundary render instrumentation. Baseline before specification commit: 22 suites / 148 tests passing.

**Target Platform**: Browser; keyboard/touch/mouse; 320px and 1280px reference widths; Next production prerender/hydration checks.

**Project Type**: Existing layered frontend application.

**Performance Goals**: An accepted A update renders only mounted A price boundaries. Zero card/item/list or unrelated price renders; zero Query writes/refetches; unchanged entry/cache references. Status-only changes render only the header subscriber.

**Constraints**: All new/changed source files below 200 physical lines, strict types, zero explicit any or lint suppression comments, stable IDs, accessible controls and feedback, explicit pointer/disabled cursors, complete Strict Mode cleanup. Keep scope within the assessment window.

**Scale/Scope**: Existing 36 content items, 30 products, 8 creators; session-scoped live prices, direction feedback, connection status/retry, and evidence. No production transport or persistence.

## Constitution Check

*Pre-research: PASS. Post-design: PASS. No exceptions or unresolved questions.*

| Principle | Design and acceptance gate |
| --- | --- |
| I. Layering/contracts | App selects mock factory; Explore imports public data types only. No UI imports transport/seed internals. Shared UI and data gain no upward dependencies. |
| II. Small/typed/accessible | Focused modules below; unknown boundary validation; preserved entity IDs; native retry Button, status semantics, focus and disabled behavior; reserved cue space and reduced motion. |
| III. State ownership | Zustand owns only live entries/status; Query/URL ownership remains unchanged. Context carries stable service/store handles, never current prices/status. |
| IV. Isolation/lifecycle | Product selector in ProductPrice; separate status subscriber; immutable entry patches; guarded paired subscriptions; adapter-only retries; reversible cleanup plus terminal owner disposal. |
| V. Evidence/delivery | Controlled fake-time tests and real boundary counters; existing feature regressions; measured references; review and typecheck/lint/tests before commits, production build before delivery. |

## Project Structure

### Documentation (this feature)

```text
specs/004-realtime-price-stream/
  spec.md
  checklists/requirements.md
  plan.md
  research.md
  data-model.md
  contracts/live-prices.md
  quickstart.md
  tasks.md                       # Implementation tasks and verified completion markers
```

### Source Code (repository root)

Paths below are implemented; verification evidence is recorded in quickstart.md.

```text
src/features/explore/
  price-types.ts                 # Entry/state/context contracts
  price-event.ts                 # Unknown validation and ISO-to-epoch conversion
  price-store.ts                 # Vanilla store factory and immutable actions
  price-stream-binding.ts        # Guarded subscription/connect/release
  price-provider.tsx             # Stable handles/context, binding effect
  use-product-live-price.ts      # One-product selector and fallback-only handling
  use-price-feedback.ts          # Local direction/expiry lifecycle
  live-price-status.tsx          # Status-only badge and retry
  product-price.tsx              # Modify: selector, formatting and feedback
  index.ts                       # Modify: explicit public composition exports
src/app/
  explore-client.tsx             # Modify: effect-owned stream/store and header composition
  page.tsx                       # Modify: static heading slot into client header
src/data/                        # Existing contracts/mock lifecycle reused unchanged
 tests/unit/explore/price-store.test.ts
 tests/unit/explore/price-stream-binding.test.ts
 tests/unit/explore/price-feedback.test.tsx
 tests/unit/explore/live-price-status.test.tsx
 tests/unit/explore/product-card.test.tsx       # Extend existing
 tests/helpers/price-stream-driver.ts          # Capturable callbacks/counts
 tests/helpers/price-render-probes.tsx         # Test-only real-boundary instrumentation
 tests/integration/realtime-prices.test.tsx
 tests/integration/price-render-isolation.test.tsx
 tests/integration/price-lifecycle.test.tsx
 tests/integration/app.test.tsx                # Extend injected session fixtures
 docs/performance/price-render-isolation.md    # Future measured evidence
```

**Structure Decision**: Keep React integration and live state inside Explore, public service contracts in data, and concrete factory selection in app. Split any approaching-cap file instead of compressing formatting. Update PROJECT_MAP.md as planned files land.

## Phase 0 — Research decisions

[research.md](research.md) records installed Next guidance, verified Zustand signatures, official references, repository behavior, alternatives, and the research-agent review. No dependency upgrade is needed. The setup helper reports the active directory name as BRANCH; `git branch --show-current` confirms the actual Git branch above. The existing ignored `.specify/feature.json` selects this feature.

## Phase 1 — Design and integration boundaries

### Composition and lifecycle

Extend app createSession to return repository, coordinator, fresh price store, stream client, and idempotent dispose. Preserve the existing effect-created session and guarded publication microtask; stream factories are inert until connection. Create no active service in rendering. Extend injected app test factories to this explicit session shape without changing ExploreDependencies for feed consumers.

PriceProvider receives stable store/client handles, wraps header status plus the existing SearchControls/ExploreFeed subtree, and binds once per client/store effect. It does not subscribe to state. Subscribe guarded price/status callbacks before connect, synchronize getStatus, and let synchronous connect notifications reach the store. Effect cleanup first invalidates callbacks, unsubscribes both listeners, then calls reversible disconnect to cancel event/reconnect work. It never terminally disposes a client needed by effect replay. App owner disposal performs terminal client.dispose and service disposal; both paths are idempotent and safe in either cleanup order. A captured callback after cleanup cannot write. Retry checks live client status at invocation, avoiding stale render-state races, and calls only client.retry when disconnected and the binding is active.

Keep this provider mounted through query loading, filtered emptiness, criteria changes and pagination. Separate preparing-session rendering from active-session children so an obsolete disposed session is never newly published. Fresh app sessions create fresh stores; reconnect within a session retains entries and timestamp ordering.

The current header lives above ExploreClient in page.tsx. Pass its static heading content as a ReactNode slot into ExploreClient, which composes the header and LivePriceStatus within the active provider; show the same heading while the session is preparing. Preserve the main landmark, h1, Suspense for URL hooks, and mobile layout. Do not pass client/store objects through a Server Component boundary.

### Store and subscription boundaries

Use createStore from zustand/vanilla. State contains prices and connectionStatus; actions accept unknown event input and validated statuses. Validate canonical millisecond UTC ISO strings with round-trip conversion, nonblank IDs, and safe nonnegative integer cents without importing mock validators. Build a safe own-key dictionary (including protection against prototype keys). Do not require the currently loaded product catalog: valid hidden-product events must survive until displayed.

Return the identical root for rejected or non-newer events. Accepted events shallow-copy the map and replace only their entry; previousPrice is the prior accepted price, undefined on the first event. A newer equal-price event advances updatedAt and may render its matching price boundary, but triggers no direction cue. Status equality is also a complete no-op. A status update preserves the entire prices reference. Rejected, duplicate/older and no-op events produce zero store notifications. Accepted root changes may notify raw Zustand listeners; atomic selector equality enforces zero unrelated component re-renders, which is the isolation requirement.

ProductPrice calls useProductLivePrice(productId), selecting the stable entry reference or undefined. Header selects only the status string. Neither selector allocates an object/array. Context carries the same handles throughout the session, with no price-driven provider state. For standalone ProductCard/ExploreFeed use without PriceProvider, support a permanently empty read-only fallback store with no stream or mutation API; hook ordering remains unconditional. Production composition always provides a session store. No module-level mutable session store or reset-in-render mechanism.

### Feedback and accessibility

Continue cents/100 formatting using en-US USD and retain existing price test IDs. Reserve cue width/height even while inactive. Expose up/down text or symbol plus a textual equivalent, readable contrast, and a polite atomic price announcement without making the whole feed live. Use no motion animation by default, satisfying reduced-motion preferences.

A local feedback hook compares the first live price with fallback and subsequent accepted prices with previousPrice. A newer unchanged-price event must preserve an active direction cue until its original expiry, without clearing it early or restarting its timer. If no cue is active, it must not create one. Track event revision for successive updates, restart the 1000ms timer only on numeric changes, clear timers on replacement/unmount, and guard queued expiry. Use receipt-time local timers, never Date.now minus mock event timestamps. A newly mounted price with an already cached value starts without a historical change flash; its next changed value triggers the cue. Fake-time tests cover equal values, rapid reversals, expiry and remount.

### Render evidence and memoization

Preserve existing FeedItem memoization for Query projection identity. Add no blanket memo/useCallback/useMemo. Store/context handles are stable by session construction; primitive/entry selectors prevent upstream renders directly. Keep number formatting straightforward unless measured cost justifies a formatter cache.

Use test-only wrappers that execute the actual FeedList, FeedItem, ProductCard and ProductPrice implementations and count each boundary, preserving memo semantics. Media-only probes are insufficient. Settle Strict Mode/query preparation before baseline; inject one A event in act; assert both A prices change and every other boundary delta is zero, with cache root/page/content/product and B-entry identity checks plus unchanged request counts. Measure feedback expiry separately. Measure status-only changes after settling feedback. Positive A price deltas may include Strict Mode/effect behavior; do not hardcode a production render count from development execution. Add a positive control proving instrumentation notices a deliberate parent render. Record actual measured tables and checked revision in docs/performance only after tests run.

### Verification and traceability

| Requirements | Planned verification |
| --- | --- |
| FR-001/002 | Store tests: validation, first event, newer/equal/older ordering, same-price freshness, own-key safety, entry/status references and no-op notifications. |
| FR-003/004, SC-001/002 | Real component/integration counters, repeated A instances/B, fallback/live formatting, Query identity and request counts, status-only isolation. |
| FR-005, SC-005/006 | Feedback direction/expiry/reversal/no-op/remount cleanup; accessible cue; browser width/layout/reduced-motion review. |
| FR-006/008, SC-004 | Binding unit tests and app/Strict Mode lifecycle tests: paired registrations, no criteria/card subscription churn, connected/reconnecting cleanup, captured stale callbacks, fresh-session timestamp reset. |
| FR-007, SC-003/006 | Real mock outcomes and fake timers: drop, recovery, exact retry deadlines, exhaustion/manual retry, repeated activation, badge/disabled/focus semantics. |
| FR-009/010 | Existing interaction/search suites plus interleaved price/Like/Save rollback cases; record render/reference evidence and complete all repository gates. |

## Complexity Tracking

No constitution violations or exceptions. The read-only empty fallback preserves standalone card reuse; it is not an active global session or second state owner. Design and implementation are complete; verification is recorded in quickstart.md and docs/performance/price-render-isolation.md.

## UI polish implementation
Keep existing hooks, Query transactions, Zustand selectors and memo boundaries intact. Change presentation in existing components; add a shared decorative SVG icon primitive. Enhance the native category select with semantic pressed buttons using the existing onCategory callback. Keep connected retry visually hidden but accessible and disabled. Use a generated SVG video poster and local playback overlay state. Verify existing timing/render suites and focused presentation assertions, then capture desktop/mobile/search/empty/action screenshots.
