# Tasks: 01 â€” Data Layer and Mock API

**Input**: [plan.md](plan.md), [spec.md](spec.md), [research.md](research.md), [data-model.md](data-model.md), [contracts/data-services.md](contracts/data-services.md), [quickstart.md](quickstart.md).

**Branch**: `feat/data-layer-and-mock-api`

**Tests**: Required by FR-014 and the constitution. Write the relevant behavioral tests first, confirm they fail for the intended missing behavior, then implement and pass them in the same logical change. Never commit failing tests or partial claimed behavior.

**Organization**: Setup â†’ shared foundations â†’ US1 (P1) â†’ US3 (P1) â†’ US2 (P2) â†’ cross-story delivery. Story numbers retain their specification identities. All tasks start unchecked; completion requires the stated verification.

## Format and execution rules

Each task has a sequential ID, optional `[P]`, story label in story phases, exact paths, and an acceptance check. `[P]` indicates independent file work after named prerequisites; it does not authorize concurrent edits to shared files. Paths are relative to the repository root. Field citations point to canonical definitions in data-model.md; implement the cited constraints without inventing weaker defaults.

Before each commit: review tracked/new/staged diffs, source component physical-line cap, prohibited constructs, then pass `npm run typecheck`, `npm run lint`, and `npm run test`. Production build is required before delivery and by Husky on push. Suggested commits below are logical groups, not permission to commit incomplete work. No push or merge is part of these tasks.

## Phase 1: Setup

**Purpose**: Reuse the working scaffold and confirm the intended scope before runtime changes.

- [X] T001 Confirm active feature, branch and baseline scripts in `.specify/feature.json`, `package.json`, `tsconfig.json`, `eslint.config.mjs`, and `vitest.config.ts`; reconcile `PROJECT_MAP.md` with planned paths and retain the current landing page. Acceptance: baseline typecheck/lint/tests pass; no package additions, UI changes or stream side effects are introduced.

## Phase 2: Foundational prerequisites

**Purpose**: Typed entities, valid catalog and deterministic operation controls shared by every story. Complete T002â€“T007 before story implementation.

- [X] T002 Define readonly domain entities and scalar unions in `src/data/types.ts`. Implement canonical [data-model.md](data-model.md#entities) constraints for `Creator.id`, `Creator.displayName`, `Creator.avatar`; `Product.id`, `Product.title`, `Product.brand`, `Product.image`, `Product.price`, `Product.currency`, `Product.category`, `Product.stockStatus`; `ContentRecord.id`, `ContentRecord.creatorId`, `ContentRecord.caption`, `ContentRecord.mediaUrl`, `ContentRecord.mediaType`, `ContentRecord.publishedAt`, `ContentRecord.likeCount`, `ContentRecord.isLiked`, `ContentRecord.saveCount`, `ContentRecord.isSaved`, `ContentRecord.productIds`; `Content.id`, `Content.creatorId`, `Content.caption`, `Content.mediaUrl`, `Content.mediaType`, `Content.publishedAt`, `Content.likeCount`, `Content.isLiked`, `Content.saveCount`, `Content.isSaved`, `Content.productIds`, `Content.creator`; `PriceUpdateEvent.productId`, `PriceUpdateEvent.newPrice`, `PriceUpdateEvent.timestamp`, using [scalar rules](data-model.md#scalar-rules). Acceptance: every required field is typed, nested collections readonly, nonempty product IDs represented by the specified tuple, no explicit any types.
- [X] T003 Define `DataError` and unknown-narrowing guard in `src/data/errors.ts`, interfaces in `src/data/contracts/explore-repository.ts` and `src/data/contracts/price-stream-client.ts`, and type-only exports in `src/data/index.ts`, following [contracts/data-services.md](contracts/data-services.md). Implement [data-model.md result objects](data-model.md#result-objects): `DataError.code`, `DataError.message`, `DataError.operation`, `DataError.contentId`; `ExploreFeedPage.items`, `ExploreFeedPage.products`, `ExploreFeedPage.nextCursor`; `LikeResult.contentId`, `LikeResult.isLiked`, `LikeResult.likeCount`; `SaveResult.contentId`, `SaveResult.isSaved`, `SaveResult.saveCount`. Acceptance: strict typecheck verifies compatible signatures; no React, routing or concrete mock exports enter the public type boundary. Depends on T002.
- [X] T004 Write seed integrity tests in `tests/unit/data/seed.test.ts` for all entity fields cited in T002, catalog counts, resolved references, category/status coverage, canonical timestamps, valid URL shapes, unique IDs, frozen nested values, deterministic assembly and isolated instances. Acceptance: fixtures with broken links/invalid money/counts/media/status/time are rejected and tests initially fail against missing seed assembly. Depends on T002â€“T003.
- [X] T005 Create creator/product fixtures in `src/data/mock/creators.ts` and `src/data/mock/products.ts` using the canonical `Creator` and `Product` field constraints cited in T002 from [data-model.md](data-model.md#entities). Acceptance: 8 creators and 30 products, all five categories and all stock statuses, stable IDs and realistic varied values; no random/time-dependent generation. Depends on T004.
- [X] T006 Create content fixtures in `src/data/mock/content.ts` and validate/assemble deeply frozen per-instance records in `src/data/mock/seed.ts`, implementing all `ContentRecord` and `Content.creator` constraints cited in T002 from [data-model.md](data-model.md#entities). Acceptance: exactly 36 varied posts, consistent references and flags/counts; T004 passes; shared creator/product identities remain immutable. Depends on T005.
- [X] T007 Implement tracked abort-aware delay and per-instance control plans in `src/data/mock/delay.ts` and `src/data/mock/controls.ts`, with focused tests in `tests/integration/data-lifecycle.test.ts`. Acceptance: zero work on import; pre/during-delay cancellation settles once and removes timers/abort registrations; latency and next/nth failure reservations occur at valid invocation, including content-scoped rules; invalid/pre-aborted calls consume no slots; reset generations cancel pending/queued registrations and rewind configured plans. Cover success/error cleanup, invalid options and failure-slot consumption using controlled time. Add a control-driver test that reserves matching calls 1 and 2, registers failOnCall for ordinal 1 without throwing, verifies later calls are unaffected, resets, and verifies matching call 1 now fails once; cover registration while the targeted call is still pending and content-scoped counters too. Depends on T003 and T006.

**Checkpoint**: Seed tests and lifecycle helper cases pass, strict checks pass, and all stories can use the same validated catalog/controls without importing UI. Suggested commit: `feat(data): add typed contracts and deterministic catalog foundations`.

## Phase 3: User Story 1 â€” Browse and find consistent content (P1, MVP)

**Goal**: Resolve valid creator/product data and retrieve predictable filtered pages through the feed operation contract.

**Independent test**: Traverse 20+16 items and verify each search field, combined category, cancellation and intentionally out-of-order read completion, without any UI or live-price store.

### Tests

- [X] T008 [US1] Write feed behavior tests in `tests/unit/data/explore-repository.test.ts`: initial/default page, complete traversal, variable limits, tie ordering, no duplicates, malformed/version/criteria/offset cursor errors, limits outside bounds, three search fields, query normalization, exact/unknown category, combined AND filtering, all linked products and empty terminal results. Acceptance: expected IDs are asserted independently of the filtering implementation and tests fail before the feed implementation. Depends on T007.
- [X] T009 [P] [US1] Add cancellation/race cases in `tests/integration/data-lifecycle.test.ts`: already-aborted and mid-delay signals, independent requests, old criteria finishing last, read failure then retry, and immutable invocation-time snapshot while an independent controlled state replacement occurs. Acceptance: all rejections are observed; no leftover read timers/listeners; replacement transport ignoring abort remains documented as requiring later query-key protection. Depends on T007.

### Implementation

- [X] T010 [US1] Implement cursor encode/decode and unknown-boundary validation in `src/data/mock/cursor.ts`, enforcing the [data-model.md cursor definition](data-model.md#result-objects): `Cursor.version`, `Cursor.query`, `Cursor.category`, `Cursor.offset`. Acceptance: versioned URI-encoded JSON binds normalized criteria, excludes limit and rejects malformed/unsafe/out-of-bounds inputs; T008 cursor cases pass. Depends on T008.
- [X] T011 [US1] Implement immutable invocation snapshots, resolved relations, normalized filtering, stable ordering and abort/failure-controlled pagination in `src/data/mock/explore-repository.ts`, following `ExploreFeedPage` constraints cited in T003 from [data-model.md](data-model.md#result-objects). Acceptance: T008â€“T009 pass, filtered items retain every linked product and unaffected domain identities, requests cannot mix criteria, prices stay seed values. Depends on T009â€“T010.
- [X] T012 [US1] Expose the implemented feed reader via `src/data/mock/index.ts` and verify it through `tests/helpers/data-contract-suite.ts` and `tests/integration/data-services.test.ts`. Use a typed `Pick<ExploreRepository, "getExploreFeed">` during this increment rather than placeholder mutation implementations; integrate the full repository in T022, assemble the services bundle in T024, and verify that bundle in T025. Acceptance: shared read-contract assertions run against the mock and a small independent scripted substitute, and all US1 cases plus existing tests pass. Depends on T011.

**Checkpoint**: US1 is demonstrable at the service boundary; no browser feed is claimed. Suggested commit: `feat(data): add cancellable filtered feed pagination`.

## Phase 4: User Story 3 â€” Receive and recover live price updates (P1)

**Goal**: Share a deterministic event producer, expose connection state and recover within a bounded retry budget with complete cleanup.

**Independent test**: Connect a client over the seed catalog, advance controlled time, observe two listeners, interrupt/recover/exhaust/retry, and dispose; repository mutations are unnecessary.

### Tests

- [X] T013 [US3] Write event/listener cases in `tests/unit/data/price-stream.test.ts`: inert creation, no immediate price, stable product rotation, alternating bounded amounts, canonical monotonic times, valid duplicate/older injection, invalid ID/price/time rejection, subscriptions without an initial status callback, unsubscribe during dispatch, multiple listeners and unchanged repository seed prices. Acceptance: tests fail for missing behavior using fake time and known catalog values. Depends on T007.
- [X] T014 [P] [US3] Add stream recovery/teardown cases in `tests/integration/data-lifecycle.test.ts`: initial connection failure, successful recovery, sequential elapsed attempts at 1/3/7 seconds, exhaustion, explicit retry, intentional disconnect during backoff, repeated connect/unsubscribe/dispose, post-disposal no-ops, fresh adapter setup after cleanup, and zero timers/listeners/callbacks after final disposal. Acceptance: expected status sequences and resource counts are asserted through the standalone stream factory without React UI or the services bundle. Bundle reset/replay assertions belong to T025. Depends on T007 and completion of T009 edits to this shared test file.

### Implementation

- [X] T015 [US3] Implement event generation/validation in `src/data/mock/price-events.ts`, enforcing canonical [data-model.md](data-model.md#entities) constraints for `PriceUpdateEvent.productId`, `PriceUpdateEvent.newPrice`, `PriceUpdateEvent.timestamp` and inherited `Product.currency` meaning. Acceptance: fixed epoch/sequence and per-product alternating price steps reproduce across resets; invalid injection never notifies; valid injected older/tied timestamps leave generator sequence unchanged. Depends on T013.
- [X] T016 [P] [US3] Implement bounded recovery scheduling in `src/data/mock/reconnect.ts` using [connection transitions](data-model.md#state-transitions) and [stream contract](contracts/data-services.md#pricestreamclient). Acceptance: exactly three configurable sequential retry delays, one retry timer maximum, success resets budget, manual stop/disposal invalidates callbacks and exhaustion schedules nothing. Depends on T014.
- [X] T017 [US3] Implement shared listener sets and connection lifecycle in `src/data/mock/price-stream.ts`, then export its factory in `src/data/mock/index.ts`. Acceptance: adapter-level T013â€“T014 pass independently of bundle assembly/reset; one producer per client, status subscribers separate, unsubscribe preserves other listeners, terminal disposal releases all work, disposed subscriptions return no-op unsubscribe, reconnect retains event sequence and never rewrites feed/catalog data. Depends on T015â€“T016 and T012 because index.ts is shared.
- [X] T018 [US3] Extend the shared stream contract assertions in `tests/helpers/data-contract-suite.ts` and `tests/integration/data-services.test.ts` to run with the mock and independent scripted substitute. Acceptance: consumer uses only PriceStreamClient, observes delivery/status/disposal through injected drivers, and adapter-specific controls stay outside consumer interfaces; all US3 tests pass. Depends on T017.

**Checkpoint**: Stream runs/reconnects/cleans up independently of product cards and stores. Suggested commit: `feat(prices): add deterministic shared stream adapter`.

## Phase 5: User Story 2 â€” Receive dependable Like and Save results (P2)

**Goal**: Provide authoritative action-specific state/counts, deterministic failures and independent per-item/action concurrency.

**Independent test**: Toggle each action twice, interleave Like and Save across items, fail selected calls, and verify authoritative results and subsequent reads without any optimistic UI.

### Tests

- [X] T019 [US2] Write mutation cases in `tests/unit/data/mutations.test.ts`: success twice, exact count consistency, unknown IDs, next/nth/content-scoped failure, same-action queued success/failure/success, invocation-reserved latency, independent Like/Save/items and immutable untouched references. Acceptance: failure affects no stored state; queued results follow invocation order; tests fail before mutation implementation. Depends on T012; run after US3 for the default priority sequence.
- [X] T020 [P] [US2] Extend pending-operation lifecycle tests in `tests/integration/data-lifecycle.test.ts` for reset/dispose with running and not-yet-started queued mutations and reads. Acceptance: every promise rejects as cancelled, no old commit affects fresh seeds or consumes reset fault slots, repository-only reset/dispose tests use the shared control/queue driver directly without the services bundle, and time advancement produces no stale work. Bundle reset preserving stream listeners is verified in T025. Depends on T014 and T018; separate file from T019.

### Implementation

- [X] T021 [US2] Implement keyed mutation queues and atomic selected-field replacement in `src/data/mock/mutations.ts`, following [data-model.md](data-model.md#entities) `ContentRecord.isLiked`, `ContentRecord.likeCount`, `ContentRecord.isSaved`, `ContentRecord.saveCount` and [result objects](data-model.md#result-objects) `LikeResult.contentId`, `LikeResult.isLiked`, `LikeResult.likeCount`, `SaveResult.contentId`, `SaveResult.isSaved`, `SaveResult.saveCount`. Acceptance: queue tails recover after rejection, settled entries are removed, commits use current independent fields, no whole-feed snapshots are rolled back, and T019 passes. Depends on T019â€“T020.
- [X] T022 [US2] Integrate mutations with the reader in `src/data/mock/explore-repository.ts` and extend action-specific shared contract assertions in `tests/helpers/data-contract-suite.ts` and `tests/integration/data-services.test.ts`. Acceptance: full ExploreRepository satisfies T003 signatures, authoritative mutation results agree with later reads, frozen read snapshots stay stable, mock/substitute consumers avoid internals, and all US1/US2 cases pass. Depends on T021.
- [X] T023 [US2] Wire queue cancellation/reset generation into `src/data/mock/controls.ts` and `src/data/mock/mutations.ts`. Acceptance: T020 passes for active and queued calls, independent-item/action queues remain isolated, fresh post-reset mutations work, and no rejected queue tail poisons later work. Depends on T022.

**Checkpoint**: Like/Save service behavior is complete; optimistic UI/rollback remains a later feature requirement. Suggested commit: `feat(data): add serialized like and save mutations`.

## Phase 6: Polish and cross-story delivery

- [X] T024 Assemble the inert `createMockDataServices` bundle and typed mock controls in `src/data/mock/index.ts`, wiring repository, stream and final disposal exactly as [contracts/data-services.md](contracts/data-services.md#mock-only-factory-and-controls). Acceptance: no mutable singleton, no work on construction, invalid options/controls reject consistently, every configured plan rewinds on reset, registrations survive reset, and all pending operations settle on disposal. Depends on T018 and T023.
- [X] T025 Verify the complete bundle in `tests/integration/data-services.test.ts` and `tests/integration/data-lifecycle.test.ts`: instance isolation, reset replay, controls after dispose, setup/cleanup/setup, stream events leaving repository snapshots/prices untouched, and all contract-driver cases. Acceptance: bundle reset preserves existing stream registrations while reporting disconnected, stops delivery/retries until explicit connect, rewinds event/fault/latency/connection sequences, and cancels pending repository work; final bundle disposal clears all registrations. Integration and unit suites pass with zero residual timers/listeners and no unhandled rejections. Depends on T024.
- [X] T026 Document implemented defaults, actual seed IDs/media hosts, reproducible failure/retry sequences, composition boundaries, state ownership, unchanged-reference evidence, actual AI assistance/review and remaining UI/performance requirements in `README.md`; reconcile `specs/001-data-layer-and-mock-api/quickstart.md` and `PROJECT_MAP.md` with real files. Acceptance: reviewer commands/scenarios are accurate, planned paths remain explicitly marked, no claim of UI/render/E2E verification, and missing requirements are reported. Depends on T025.
- [X] T027 Run final typecheck, lint, full tests and production build; review source physical-line/prohibited-construct scans, architecture imports, tracked/new/staged diffs and feature links; record actual results in `README.md` and verified task status in `specs/001-data-layer-and-mock-api/tasks.md`. Acceptance: all mandatory gates pass, delivered behavior satisfies FR-001â€“014/SC-001â€“005, no hooks bypassed, and incomplete work stays unchecked with an explanation. Depends on T026.

**Checkpoint**: Full adapter milestone is reviewable and verified. Suggested commit for T024â€“T025: `feat(data): compose isolated mock services and lifecycle controls`. Suggested documentation commit after verification: `docs(data): document mock controls and validation outcomes`.

## Dependencies and execution order

```text
T001 â†’ T002 â†’ T003 â†’ T004 â†’ T005 â†’ T006 â†’ T007
Foundation â†’ US1: (T008 + T009) â†’ T010 â†’ T011 â†’ T012
Foundation â†’ US3: (T013 â†’ T015) + (T014 â†’ T016) â†’ T017 â†’ T018
US1 â†’ US2: (T019 + T020) â†’ T021 â†’ T022 â†’ T023
US3 + US2 â†’ T024 â†’ T025 â†’ T026 â†’ T027
```

Default sequential priority order is US1 â†’ US3 â†’ US2. US3 core event/retry modules depend on catalog/controls, not feed/mutations; its public export and shared lifecycle tests wait for earlier edits as explicitly listed. US2 reads the US1 state. Final bundle assembly waits for every story. Tests may be written before modules, but no commit may leave them failing. The graph summarizes dependencies; task-specific prerequisites and shared-file exclusions also apply.

## Parallel examples per story

- **US1**: After T007, T008 writes feed tests while T009 writes lifecycle race tests in a different file. T010 cursor work follows T008 and may overlap finishing T009; T011 waits for both.
- **US3**: After its tests are written, T015 event-generation code and T016 recovery code can proceed independently in different modules. Integrate both in T017. Do not edit lifecycle or index files concurrently with another story.
- **US2**: After US1/US3 checkpoints, T019 mutation tests and T020 lifecycle tests can be written independently. Queue implementation/integration is sequential because both touch shared state and controls.

These are scheduling opportunities; this task list does not require sub-agents or parallel execution. Do not start a marked task before its prerequisite is complete.

## Implementation strategy and scope

1. Reuse existing tooling; implement shared domain/catalog/controls with tests. No framework scaffolding or dependency maintenance tasks are needed.
2. Deliver US1 as the service-level MVP: valid resolved pages, filtering and cancellation. The temporary typed reader exposes only completed behavior; do not fake missing mutation methods.
3. Add US3 next because real-time behavior has P1 priority; demonstrate its lifecycle using events and fake time.
4. Add US2 authoritative mutations, compose the complete bundle, and validate every quickstart scenario. Group tests with the implementation they verify and run all checks before each suggested commit.
5. Keep UI/store/URL integration in its later specifications: optimistic rollback, stale-response suppression despite ignored cancellation, accessible ProductCard, smallest per-product selectors, retained last prices and measured render isolation remain mandatory. No application provider wiring, React memoization, real backend or Playwright work belongs here.

## Requirement coverage

| Requirement/outcome | Tasks |
| --- | --- |
| FR-001, strict entities/errors | T002â€“T004, T027 |
| FR-002â€“003, deterministic valid seeds/reset | T004â€“T007, T020, T023â€“T025 |
| FR-004, swappable contracts | T003, T012, T018, T022, T024 |
| FR-005â€“007, pagination/search/abort/races | T007â€“T012 |
| FR-008â€“009, authoritative actions/concurrency/fault controls | T007, T019â€“T025 |
| FR-010â€“013, events/recovery/disposal/ordering fixtures | T013â€“T018, T024â€“T025 |
| FR-014, automated acceptance | T004, T007â€“T009, T012â€“T014, T018â€“T020, T022, T025, T027 |
| SC-001â€“002, complete pages/search | T004â€“T006, T008â€“T012 |
| SC-003, count/failure consistency | T019â€“T025 |
| SC-004, recovery/resource cleanup | T013â€“T018, T025 |
| SC-005, substitution | T012, T018, T022, T025 |

All constrained domain fields are cited in implementing T002, T005â€“T006 and T015/T021; result/error/cursor fields are cited in T003/T010. Citations resolve to the canonical field rows and scalar rules in data-model.md rather than duplicating their constraints here.


## Implementation verification record

Verified on 2026-12-06 using Node 20.20.2/npm 11.6.1: typecheck and lint passed;
all 84 tests across 7 files passed; production build passed. Documentation links,
source dependency boundaries, physical component line counts and prohibited
construct scans passed. The host emitted its existing TLS environment warning
during build. No browser visual, fresh-clone or Playwright verification was run.
All T001-T027 acceptance checks are complete for the specified data-service scope;
UI/URL/optimistic-cache/price-store/render-isolation integration remains explicitly
outside this milestone. See README and the reference-stability evidence for limits.
