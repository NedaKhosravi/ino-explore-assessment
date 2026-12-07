# Tasks: 04 — Real-Time Prices, Render Isolation, and Connection Lifecycle

**Input**: Design documents in `specs/004-realtime-price-stream/`.
**Prerequisites**: [plan.md](plan.md), [spec.md](spec.md), [research.md](research.md), [data-model.md](data-model.md), [contracts/live-prices.md](contracts/live-prices.md), and [quickstart.md](quickstart.md).
**Branch**: `feat/realtime-price-stream`
**Tests**: Required by FR-010 and AGENTS.md. Write behavior tests first and observe relevant failures before implementation; existing coverage may already pass and must stay enabled. Commit only complete logical groups with passing gates.
**Organization**: Setup → foundation → US1 → US2 → US3 → final evidence. All three stories are P1; this order follows the specification. All 28 tasks are verified; implementation, browser and delivery evidence is recorded in quickstart.md.

## Format: `[ID] [P?] [Story] Description`

- `[P]` means separate-file work can proceed alongside the stated peers after prerequisites. It does not authorize delegation or concurrent edits to shared files.
- Story labels appear only in story phases. Each task gives exact paths, acceptance and dependencies; paths for new files are planned until implemented.
- Source files introduced/changed must remain below 200 physical lines, with zero explicit `any` and zero `eslint-disable` comments. Preserve layering, stable entity-based test IDs, semantic controls, ARIA, focus, touch targets, explicit `cursor-pointer`, and overriding `cursor-not-allowed` with actual disabled behavior.
- Never write live values to Query data, pass them through feed/card props, or add a competing reconnect loop. Every memo/useMemo/useCallback needs a concrete identity boundary or measured-cost justification.

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Verify the existing project; do not reinitialize dependencies or tooling.

- [X] T001 Confirm `.specify/feature.json`, `AGENTS.md`, `.specify/memory/constitution.md`, and `PROJECT_MAP.md` against the actual branch; run existing typecheck/lint/tests and record the starting revision and actual outcomes in `specs/004-realtime-price-stream/quickstart.md`. Acceptance: feature 004 and branch feat/realtime-price-stream are selected, with no unexplained baseline failures.
- [X] T002 Review `node_modules/next/dist/docs/app/getting-started/server-and-client-components.md`, `src/data/contracts/price-stream-client.ts`, `src/data/mock/price-stream.ts`, `src/app/explore-client.tsx`, and `specs/004-realtime-price-stream/research.md`. Acceptance: confirm serializable heading-slot composition, synchronous connection notifications, paired subscriptions, reversible disconnect versus terminal disposal, and adapter-owned backoff; resolve design drift before implementation. Depends on T001.

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Provide typed state, controllable services, atomic updates, and a safe shared binding before story integration. Depends on T001–T002.

- [X] T003 [P] Define live-entry/store/context types in `src/features/explore/price-types.ts`. Implement the type constraints for `LivePriceEntry.price`, `LivePriceEntry.previousPrice`, and `LivePriceEntry.updatedAt` from [data-model.md — LivePriceEntry](data-model.md#livepriceentry), and `PriceState.prices`/`PriceState.connectionStatus` from [data-model.md — PriceState and actions](data-model.md#pricestate-and-actions). Acceptance: strict typed contracts preserve public data types and introduce no UI dependency in data; can run alongside T004.
- [X] T004 [P] Add `tests/helpers/price-stream-driver.ts` implementing the public client contract with controlled event/status delivery, current status, call/registration counts, idempotent unsubscription, and captured obsolete callbacks. Acceptance: tests can deliver synchronous connection notifications and deliberately invoke released listeners without importing UI internals; can run alongside T003.
- [X] T005 Add `tests/unit/explore/price-store.test.ts` for invalid boundary values, first/newer/same-price events, duplicate/older/equal-conflicting timestamps, safe own-key IDs, hidden products, first-accepted ordering, unaffected entry identities, status isolation, and exact-root/no-notification no-ops. Acceptance: tests expose absent behavior before T006 and verify epoch conversion plus previous-value semantics. Depends on T003.
- [X] T006 Implement unknown-event validation in `src/features/explore/price-event.ts` and the fresh vanilla store factory/actions in `src/features/explore/price-store.ts`. Apply `PriceUpdateEvent.productId`, `PriceUpdateEvent.newPrice`, and `PriceUpdateEvent.timestamp` constraints from [data-model.md — Existing event](data-model.md#existing-event); implement `LivePriceEntry.price`, `LivePriceEntry.previousPrice`, `LivePriceEntry.updatedAt` from [data-model.md — LivePriceEntry](data-model.md#livepriceentry) and `PriceState.prices`/`PriceState.connectionStatus` from [data-model.md — PriceState and actions](data-model.md#pricestate-and-actions). Acceptance: T005 passes, only one entry changes per accepted event, and there are no mock-validator, QueryClient, routing, or React imports. Depends on T005.
- [X] T007 Add `tests/unit/explore/price-stream-binding.test.ts` covering subscribe-before-connect, initial/final status synchronization, synchronous notifications, single paired registrations, repeated release, reversible reattachment, guarded retry, and captured callbacks after release. Acceptance: failures demonstrate the binding contract before T008; use the T004 driver, not real-time waits. Depends on T004 and T006.
- [X] T008 Implement `src/features/explore/price-stream-binding.ts`, `src/features/explore/price-provider.tsx`, and `src/features/explore/use-product-live-price.ts`; export required composition contracts from `src/features/explore/index.ts`. Acceptance: T007 passes; stable context handles never carry current values; product selectors return one stable entry; no-provider cards use the planned permanently empty read-only fallback; cleanup invalidates callbacks, unsubscribes and disconnects without terminal disposal. Guard retry by active binding and current client status, with no UI retry timer. Depends on T007.

**Checkpoint**: Foundation tests pass. No active service is created during rendering. T003/T004 are the only parallel foundation pair; tests and their implementations remain sequential. Suggested commit: `feat(prices): add atomic price state and guarded stream binding` (T003–T008 together, or smaller independently passing groups).

## Phase 3: User Story 1 — Current Prices Without Disruption (Priority: P1, MVP)

**Goal**: Show matching live prices and accessible direction feedback with zero unrelated rendering.
**Independent Test**: Under Strict Mode, settle Query preparation, render A in two items and B elsewhere, inject one changed A event, and compare actual component counts, prices, identities and request counts. Measure feedback expiry separately.

### Tests first

- [X] T009 [P] [US1] Add fake-timer tests in `tests/unit/explore/price-feedback.test.tsx` for first-change fallback comparison, subsequent direction, rapid reversals, same-price events preserving active cues to their original deadline without restarting them (including arrival at 500ms), no cue for unchanged values when inactive, 999/1000ms expiry, timer replacement, cached-value remount, product identity change, and unmount cleanup. Acceptance: enforce the local revision/direction/timer rules in [data-model.md — Feedback model](data-model.md#feedback-model); can run alongside T010/T011 after T008.
- [X] T010 [P] [US1] Extend `tests/unit/explore/product-card.test.tsx` and add initial `tests/integration/realtime-prices.test.tsx` scenarios for all existing fields/test IDs, fallback-only use, cents/USD including zero, live replacement, repeated product instances, hidden-product reveal, and non-color-only price feedback semantics. Acceptance: value changes require no feed refresh or repository read; can run alongside T009/T011 after T008.
- [X] T011 [P] [US1] Add test-only real-boundary instrumentation in `tests/helpers/price-render-probes.tsx` for FeedList, FeedItem, ProductCard and ProductPrice while preserving existing memo semantics. Acceptance: execute real implementations and expose per-ID counters plus a positive-control parent render; do not substitute media-only counters or mock the card UI. Can run alongside T009/T010 after T008.
- [X] T012 [US1] Add `tests/integration/price-render-isolation.test.tsx` using T011 instrumentation and existing Query fixtures. Acceptance: after settled baselines, an A-only event updates both A displays, gives zero deltas for B and all cards/items/list, preserves Query root/pages/content/products and B-entry identities, and makes zero extra reads; feedback expiry is measured in a separate act/timer step. Include the positive control. Depends on T011; run before T014 to observe missing live integration.

### Implementation and integration

- [X] T013 [US1] Implement local receipt-time direction/expiry behavior in `src/features/explore/use-price-feedback.ts`. Acceptance: T009 passes; historical cached values do not flash on mount, a newer equal price preserves an active cue until its original expiry without clearing/restarting it and creates no cue when inactive, and invalidated expiry cannot update an unmounted boundary. No store or Query writes. Depends on T009.
- [X] T014 [US1] Connect the atomic product selector and feedback hook inside `src/features/explore/product-price.tsx`, retaining existing props/IDs and integer-cent currency formatting. Acceptance: T010/T012 pass, accessible textual direction occupies reserved space, reduced motion is respected, and no card/ancestor subscribes to prices. Keep existing `src/features/explore/product-card.tsx` composition stable. Depends on T010, T012 and T013.
- [X] T015 [US1] Extend the effect-owned session factory/type in `src/app/explore-client.tsx` with a fresh store and app-selected mock client; wrap the search/feed subtree with the public PriceProvider and update injected factories in `tests/integration/app.test.tsx`. Acceptance: guarded session publication survives Strict Mode, terminal disposal releases all owned services idempotently, no criteria/page change recreates the stream, and existing feed/search tests pass. Depends on T014.
- [X] T016 [US1] Extend `tests/integration/realtime-prices.test.tsx` with interleaved price/Like success and price/Save failure rollback, plus fresh hidden-product display; run US1 and existing interaction/search regressions and record actual results in `specs/004-realtime-price-stream/quickstart.md`. Acceptance: independent interaction fields and live prices survive each completion/rollback, identities remain stable, and the US1 independent test passes. Depends on T015.

**Checkpoint**: US1 is a demonstrable live-price MVP with safe foundational cleanup. US2/US3 remain required for feature completion. Suggested commits: `feat(prices): render isolated live prices with accessible feedback` (T009–T014), then `feat(prices): compose a shared Explore price session` (T015–T016); keep associated tests with each behavior and pass every gate.

## Phase 4: User Story 2 — Understand Failures and Recover (Priority: P1)

**Goal**: Present a compact status/retry control, retain prices through failure, and resume after automatic or manual recovery.
**Independent Test**: Use the real mock adapter with explicit connection outcomes and fake timers to drive connection, drop, retry success, exhaustion and manual retry without clearing prices or fetching the feed.

### Tests first

- [X] T017 [P] [US2] Add `tests/unit/explore/live-price-status.test.tsx` for each status label, polite status semantics, stable contract IDs, accessible retry name, native disabled behavior, pointer/disabled cursors, and guarded repeated activation. Acceptance: assertions follow `specs/004-realtime-price-stream/contracts/live-prices.md` header contract and fail before T019; can run alongside T018 after T016.
- [X] T018 [P] [US2] Add recovery scenarios in `tests/integration/price-lifecycle.test.tsx` using the real mock client with explicit outcomes and fake timers. Acceptance: verify initial connect failure/recovery, drop retaining prices, retries at cumulative +1/+3/+7s, exhaustion with no automatic restart, manual success, resumed newer events, zero extra feed reads and no overlapping retry. Can run alongside T017 after T016.

### Implementation and integration

- [X] T019 [US2] Implement `src/features/explore/live-price-status.tsx` using only the status selector and guarded retry handle; reuse shared Badge/Button. Acceptance: T017 passes; Retry stays mounted with reserved space and is enabled only while disconnected; status changes do not replace context handles; no extra reconnect scheduler exists. Depends on T017.
- [X] T020 [US2] Compose LivePriceStatus in the header through a static heading ReactNode slot from `src/app/page.tsx` into `src/app/explore-client.tsx`, adding only required public exports in `src/features/explore/index.ts`. Acceptance: T018 and app heading tests pass; preserve main/h1, session preparation, URL Suspense and mobile layout; service handles never cross the server/client boundary. Depends on T018 and T019.
- [X] T021 [US2] Extend `tests/integration/price-render-isolation.test.tsx` for status-only transitions after feedback settles; run recovery and accessibility suites and record results in `specs/004-realtime-price-stream/quickstart.md`. Acceptance: only the header status subscriber renders, with zero price/card/item/list deltas and unchanged price-map/Query references; the US2 independent test passes. Depends on T020.

**Checkpoint**: Status is truthful, retained prices remain usable, exhaustion stops, and manual recovery works. Suggested commit: `feat(prices): expose connection status and bounded recovery` (T017–T021 with passing tests).

## Phase 5: User Story 3 — Leave Without Background Work (Priority: P1)

**Goal**: Prove one active stream through browsing and complete cleanup on replay, unmount and session replacement.
**Independent Test**: Under Strict Mode, change criteria/pages and mounted cards, unmount while connected/reconnecting/feedback is pending, then advance timers and call captured obsolete listeners; mount a fresh session with reset timestamps.

### Tests first

- [X] T022 [P] [US3] Extend `tests/integration/price-lifecycle.test.tsx` for paired listener counts and no subscription/connection churn during search/category, pagination, empty results and card remounts; unmount while connected, reconnecting and feedback is pending; invoke captured released callbacks using the controlled driver. Acceptance: one active shared client/two registrations after replay, zero owned timers/listeners after cleanup, and zero subsequent price/status writes. Can run alongside T023 after T021.
- [X] T023 [P] [US3] Extend `tests/integration/app.test.tsx` for app-owner disposal, obsolete session publication, fresh sessions accepting reset timestamp sequences, and two independent price providers. Acceptance: replay does not reconnect a terminally disposed client, each session is disposed once, and old callbacks cannot alter replacement/other-provider state. Can run alongside T022 after T021.

### Lifecycle acceptance

- [X] T024 [US3] Verify the T022/T023 lifecycle scenarios and correct any exposed ownership/guard gaps in `src/features/explore/price-stream-binding.ts`, `src/features/explore/price-provider.tsx`, `src/features/explore/use-price-feedback.ts`, and `src/app/explore-client.tsx`; do not add redundant lifecycle machinery if the foundation already passes. Acceptance: both cleanup orders are safe, only binding cleanup is reversible, owner disposal is terminal/idempotent, and all lifecycle/earlier-story regressions pass. Record actual results in `specs/004-realtime-price-stream/quickstart.md`. Depends on T022 and T023.

**Checkpoint**: US3 integration evidence establishes lifecycle safety beyond the foundational unit tests. Suggested commit: `test(prices): prove stream isolation and session cleanup`; use `fix(prices): close session cleanup gaps` if behavior fixes are needed, grouping the relevant tests with them.

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: Record real evidence and finish the full acceptance contract. Depends on all story checkpoints.

- [X] T025 [P] Record measured render deltas, Query/store identity evidence, request counts, Strict Mode context, checked revision and memoization decisions in `docs/performance/price-render-isolation.md`. Acceptance: cite actual T012/T021/T024 results and distinguish event/feedback/status phases and development from production counts; no fabricated measurements. Can run alongside T026 after T024.
- [X] T026 [P] Update `README.md`, `docs/README.md`, and `PROJECT_MAP.md` for implemented module/test paths, price-store ownership, adapter lifecycle/retry, mock failure controls, evidence links, exact commands, limitations and transparent AI usage/review notes. Acceptance: planned entries become implemented only when present and verified; no claim of unperformed human/browser checks. Can run alongside T025 after T024.
- [X] T027 Execute the browser scenarios in `specs/004-realtime-price-stream/quickstart.md` at 320px and 1280px, covering keyboard retry, visible focus, disabled controls, status/price semantics, reduced motion, reserved feedback/header space and no horizontal scrolling/layout shifts. Acceptance: record actual evidence and any unperformed checks/limitations in that guide and `README.md`; jsdom alone is not visual layout proof. Depends on T025 and T026.
- [X] T028 Review tracked/untracked/staged diffs, source line counts and prohibited constructs; run `npm run typecheck`, `npm run lint`, `npm run test`, and `npm run build` without racing generated types; reconcile all FR/SC coverage and update verified task status in `specs/004-realtime-price-stream/tasks.md` and actual outcomes in `specs/004-realtime-price-stream/quickstart.md`. Acceptance: every required automated gate passes, delivery gaps are stated honestly, and no test-only red intermediate state is committed. Depends on T027.

**Checkpoint**: Full Feature 04 acceptance, required evidence and delivery gates complete. Suggested commits: `docs(prices): record render isolation and lifecycle evidence` and `docs(prices): document verified live-price delivery`, each focused and independently passing.

## Dependencies & Execution Order

```text
T001 → T002 → {T003, T004}
T003 → T005 → T006
{T004, T006} → T007 → T008
T008 → {T009, T010, T011}; T011 → T012; T009 → T013
{T010, T012, T013} → T014 → T015 → T016                  # US1
T016 → {T017, T018}; T017 → T019
{T018, T019} → T020 → T021                              # US2
T021 → {T022, T023} → T024                              # US3
T024 → {T025, T026} → T027 → T028                       # Delivery
```

All stories are P1. Execute US1 → US2 → US3 because they integrate the same app boundary, while keeping independent story acceptance scenarios. US1 can be demonstrated after foundation without the status UI; US2 can be verified with controlled existing product fixtures, and US3 with controlled event/status callbacks. No story may waive shared lifecycle correctness until a later phase; foundation already implements safe cleanup, while US3 proves full integration.

Within each test/implementation pair, write tests first and observe the expected failure, then make the complete logical group pass before committing. Before staging or committing any group review new, changed and staged files and pass typecheck/lint/non-watch tests. Production build is required before delivery and by the existing pre-push hook; do not bypass hooks. Stop at checkpoints to validate, not to seek routine approval. No push, merge or deployment is part of task generation.

## Parallel Examples

- **Foundation**: After T002, T003 types and T004 controlled driver touch different files and can proceed independently. T005–T008 remain dependent.
- **US1**: After T008, write T009 feedback tests, T010 card/value tests and T011 real-boundary probes independently. T012 waits for probes; T014 waits for tests and feedback implementation. Do not edit the same integration file concurrently.
- **US2**: After T016, T017 status unit tests and T018 recovery integration tests are separate-file opportunities. Header composition waits for both tests and the status component.
- **US3**: After T021, T022 lifecycle integration tests and T023 app-session tests can proceed independently. T024 integrates and verifies both.
- **Polish**: T025 performance evidence and T026 README/map/index updates can proceed separately after all stories; browser validation and final gates are sequential.

## Implementation Strategy

Start with setup and the shared foundation, then deliver US1 as the smallest useful live-price slice with complete foundational cleanup. Add US2 recovery/status and US3 integration lifecycle proof without changing data transport contracts. Finish evidence, documentation and browser/delivery checks. No dependency upgrade, production transport, persistent prices or extra feature is needed.

Suggested commit groups above are logical checkpoints, not permission to commit incomplete work. T001/T002 verification notes may accompany the first passing foundation change. Tests remain with behavior; the final phase must not become a deferred testing milestone. Mark tasks complete only after their acceptance is verified.

## Requirement and Field Traceability

| Requirement/outcome | Tasks |
| --- | --- |
| FR-001/002: normalized atomic state, validation and ordering | T003, T005, T006 |
| FR-003/004, SC-001/002: selective display and reference/render stability | T008, T010–T016, T021, T025 |
| FR-005, SC-005: accessible direction/expiry | T009, T013, T014, T027 |
| FR-006/008, SC-004: shared binding, ownership and cleanup | T004, T007, T008, T015, T022–T024 |
| FR-007, SC-003: bounded recovery and manual retry | T017–T020 |
| FR-009: search and optimistic interaction compatibility | T015, T016, T022, T028 |
| FR-010: deterministic automated proof and documented evidence | T005, T007, T009–T012, T016–T018, T021–T025, T028 |
| SC-006: accessible status/controls and responsive layout | T017, T019, T020, T027 |

Constrained fields resolve to canonical definitions rather than duplicated rules:

| Canonical data-model field | Implementing tasks |
| --- | --- |
| [PriceUpdateEvent.productId, .newPrice, .timestamp](data-model.md#existing-event) | T006 explicitly cites each field |
| [LivePriceEntry.price, .previousPrice, .updatedAt](data-model.md#livepriceentry) | T003 and T006 explicitly cite each field |
| [PriceState.prices, .connectionStatus](data-model.md#pricestate-and-actions) | T003 and T006 explicitly cite each field |

**Generation summary**: 28 verified tasks: setup 2, foundation 6, US1 8, US2 5, US3 3, polish 4. Every task has a sequential ID, exact paths, acceptance and an explicit phase/task prerequisite. `[P]` marks only the peer groups listed above. Task generation establishes readiness; it does not establish implementation or render evidence.

## UI polish follow-up
- [x] Polish existing UI presentation and compatible controls; verify updated visible-ID and price-copy assertions plus category pills. Suggested commit: feat(ui): polish Explore controls and cards.
- [x] Pass typecheck, lint, test and build; recapture six screen-shots and review mobile/desktop layouts. Suggested commit: docs(ui): record polish verification and screenshots.
