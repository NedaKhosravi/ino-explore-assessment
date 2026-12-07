# Tasks: 02 — Design System Primitives, Explore Feed, ProductCard, and Optimistic Like/Save

**Input**: Design documents in `specs/002-explore-feed-and-ui/`
**Prerequisites**: [plan.md](plan.md), [spec.md](spec.md), [research.md](research.md), [data-model.md](data-model.md), [UI/cache contracts](contracts/ui-and-cache.md), [quickstart.md](quickstart.md), constitution v1.0.0.
**Branch**: `feat/explore-feed-and-ui`
**Status**: Implemented and verified on 2026-12-06; all 38 tasks completed.
**Tests**: Required by FR-013. Write the specified tests first, observe the relevant failure, then implement and pass them before committing the logical group. Do not commit failing intermediate tests.

## Format: `[ID] [P?] [Story] Description`

`[P]` identifies disjoint-file work eligible to run concurrently only after its stated prerequisites pass; it does not authorize spawning agents. `[US1]`–`[US3]` map to spec stories. Paths are relative to the repository root. Every task has an acceptance check and dependency; unchanged domain constraints are cited rather than redefined.

## Path Conventions

Application composition: `src/app/`. Shared presentation: `src/shared/ui/`. Feed implementation: `src/features/explore/`. Reuse public `src/data/` contracts without changing their schemas. Tests: `tests/unit/`, `tests/integration/`, `tests/helpers/`. Evidence: `docs/performance/`. Keep PROJECT_MAP.md current as concrete paths replace planned entries.

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Confirm the existing scaffold and establish controlled service fixtures; do not reinitialize tools or add packages.

- [X] T001 Confirm `package.json`, `.specify/feature.json`, and `specs/002-explore-feed-and-ui/checklists/requirements.md` select this feature and satisfy the constitution; run existing typecheck/lint/test scripts and record the baseline in `specs/002-explore-feed-and-ui/quickstart.md`. Acceptance: actual results recorded, no unresolved checklist items, no runtime code changes. Depends: none.
- [X] T002 Create `tests/helpers/explore-driver.tsx` with isolated QueryClient/provider setup and a scripted public ExploreRepository supporting deferred reads/toggles, selected failures, ignored abort signals and snapshot-before-delay responses. Reuse typed fixtures at the test boundary and expose call counts/disposal; do not leak mock internals into UI. Acceptance: existing tests still pass and later story tests can control settlement order. Depends: T001.

**Suggested commit**: `test(explore): add controlled repository fixtures` (include only working helper/baseline changes).

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Typed boundaries, accessible primitives and synchronization infrastructure shared by the stories. Complete this phase before story implementation.

- [X] T003 Define committed criteria, infinite-cache/page parameter types, feature dependencies and per-action transaction types in `src/features/explore/types.ts`, reusing public data exports. Cite [data-model.md — Query-owned state](data-model.md#query-owned-state) for query normalization/page parameters and [Entities](data-model.md#entities-and-relations) for `ExploreFeedPage.items`, `ExploreFeedPage.products`, `ExploreFeedPage.nextCursor`. Acceptance: typed null-cursor and criteria-key contracts compile without new domain entities. Depends: T002.
- [X] T004 Define semantic color/type/spacing/radius variables and Tailwind mappings in `src/shared/ui/tokens.css`; import them through `src/app/globals.css`. Acceptance: existing app still builds, semantic surface/text/accent/focus/status tokens are available with readable contrast candidates. Depends: T003.
- [X] T005 Write `tests/unit/ui/primitives.test.tsx` covering labels, focus, required stable test IDs, default button type, disabled click behavior/cursor precedence, badge text, loading announcements and decorative skeletons. Acceptance: new behavior fails before implementation; existing tests remain unaffected. Depends: T004.
- [X] T006 Implement typed Button and labeled Input in `src/shared/ui/button.tsx` and `src/shared/ui/input.tsx` per contracts. Acceptance: corresponding T005 assertions pass, semantic keyboard behavior and overriding disabled cursors are present, each component <=199 physical lines. Depends: T005.
- [X] T007 [P] Implement generic Badge, Spinner and Skeleton in `src/shared/ui/badge.tsx`, `src/shared/ui/spinner.tsx`, and `src/shared/ui/skeleton.tsx`. Acceptance: corresponding T005 tests pass; feature-domain stock mapping stays outside shared UI and status announcements are not duplicated. Depends: T005.
- [X] T008 [P] Write `tests/unit/ui/media.test.tsx` for lazy loading, meaningful alternatives, source changes and failed-image fallback. Acceptance: controlled load/error events prove the intended behavior before implementation, without real network access. Depends: T005.
- [X] T009 Implement lazy/fallback Media in `src/shared/ui/media.tsx` and public primitive exports in `src/shared/ui/index.ts`. Choose a lint-compliant image implementation under existing Next.js rules without suppression comments; include sizing/source support needed for seed hosts. Acceptance: T008 passes and shared UI imports no data/feature/app code. Depends: T006–T008.
- [X] T010 Write `tests/unit/explore/interaction-coordinator.test.ts` for synchronous item/action exclusion, independent Like/Save keys, revision changes, abortable idle waiting, final-unlock notification, cancellation cleanup and disposal. Acceptance: synchronization tests fail before implementation and use controlled promises rather than real delays. Depends: T003.
- [X] T011 Implement `src/features/explore/interaction-coordinator.ts` with session-scoped locks, revision, abortable waiters and key-scoped busy subscriptions; store no entity/count values. Acceptance: T010 passes, setup failures cannot strand locks, final unlock wakes once, and disposal removes waiters/listeners. Depends: T010.

**Checkpoint**: Shared contracts and accessible UI are usable, synchronization tests pass, and all source constraints hold.

**Suggested commits**: `feat(ui): add accessible tokens and primitives` (T004–T009 with tests); `feat(explore): add typed session coordination` (T003/T010/T011 with tests). Commit only passing coherent groups; T003 may remain unstaged until its group is ready.

## Phase 3: User Story 1 — Discover content and linked products (Priority: P1, MVP)

**Goal**: Show the first 20 items and complete, accessible product cards in a responsive feed.
**Independent Test**: Inject a controlled first page, inspect every product field/media state, and verify initial loading and keyboard semantics without pagination or mutations enabled.

### Tests for User Story 1

- [X] T012 [P] [US1] Write `tests/unit/explore/product-card.test.tsx` for all visible product fields, three readable stock labels, zero/fallback USD formatting, repeated product instances and image failure. Acceptance: expectations include visible ID/currency and unique content/product-based IDs and fail before implementation. Depends: Phase 2.
- [X] T013 [P] [US1] Write initial-render cases in `tests/integration/explore-feed.test.tsx` for skeleton-to-20 transition, repository order, resolved creators/all linked products, lazy media alternatives and labeled video controls. Acceptance: scripted reads stay pending until released; no mutation or stream dependency is needed. Depends: Phase 2.

### Implementation for User Story 1

- [X] T014 [US1] Implement `src/features/explore/product-card.tsx` and `src/features/explore/product-price.tsx`, citing [data-model.md — Entities](data-model.md#entities-and-relations) for `Product.id`, `Product.title`, `Product.brand`, `Product.image`, `Product.price`, `Product.currency`, `Product.category`, `Product.stockStatus`. Acceptance: T012 passes and the smallest price child accepts product ID/fallback/currency without a live store or feed-price subscription. Depends: T012.
- [X] T015 [US1] Implement `src/features/explore/content-media.tsx` and presentation-only `src/features/explore/feed-item.tsx`, citing [data-model.md — Entities](data-model.md#entities-and-relations) for `Content.id`, `Content.creatorId`, `Content.creator`, `Content.caption`, `Content.mediaUrl`, `Content.mediaType`, `Content.publishedAt`, `Content.productIds`, `Creator.id`, `Creator.displayName`, `Creator.avatar`. Acceptance: typed resolved metadata and all products render; video has native controls/no autoplay, stable identity and fallback alternatives. Depends: T014.
- [X] T016 [US1] Add pure first-seen content/product projection to `src/features/explore/feed-cache.ts` and projection/reference cases to `tests/unit/explore/feed-cache.test.ts`. Cite [data-model.md — Query-owned state](data-model.md#query-owned-state) and [Entities](data-model.md#entities-and-relations) for `ExploreFeedPage.items` and `ExploreFeedPage.products`. Acceptance: duplicate IDs collapse without dropping linked products, stable projections retain unchanged product/item references, no input is mutated. Depends: T015.
- [X] T017 [US1] Implement initial criteria-keyed `useInfiniteQuery` in `src/features/explore/use-explore-feed.ts` and compose `src/features/explore/explore-feed.tsx`, `src/features/explore/feed-list.tsx`, `src/features/explore/feed-status.tsx`. Acceptance: T013 passes, request uses initial null cursor/limit 20/abort signal, initial statuses announce once, semantic articles use stable IDs and layout is mobile-first. Depends: T013/T016/T011.
- [X] T018 [US1] Expose the feature through `src/features/explore/index.ts` and compose it in `src/app/explore-client.tsx` and `src/app/page.tsx`, preserving `src/app/providers.tsx` QueryClient ownership. Acceptance: effect-owned mock/coordinator readiness and cleanup survive Strict Mode replay; UI never imports seed/transport internals and imports start no work. Depends: T017.
- [X] T019 [US1] Update `tests/integration/app.test.tsx` for actual feed composition and add Strict Mode session/repository disposal assertions using the injected fixture. Acceptance: production entry retains its Explore heading, replay uses an active fresh session, at most one active request per cursor exists, cancelled attempts may restart but only one response is accepted without duplicate items, final unmount aborts owned work, and all US1 tests pass. Depends: T018.

**Checkpoint**: US1 is demonstrable independently; product fields and first-page behavior pass. No working action controls are shown until US3 supplies behavior.
**Suggested commit**: `feat(explore): render accessible content and product cards` (T012–T019 plus required map entries; all checks passing).

## Phase 4: User Story 2 — Continue browsing and recover (Priority: P1)

**Goal**: Complete reliable automatic/manual pagination and explicit loading/empty/error/end states.
**Independent Test**: Traverse 20+16 items through observer and keyboard paths, inject overlapping/empty/failing pages and verify recovery retains loaded content without Like/Save enabled.

### Tests for User Story 2

- [X] T020 [P] [US2] Add `tests/helpers/intersection-observer.ts` with explicit intersection delivery, disconnected-instance tracking and unavailable-observer mode. Acceptance: tests can assert cleanup and concurrent triggers without browser timing. Depends: Phase 2.
- [X] T021 [US2] Extend `tests/integration/explore-feed.test.tsx` for 20+16 traversal, overlap/duplicate-only/empty terminal pages, repeated cursor protection, simultaneous manual/observer triggers, unsupported observer, initial empty/error retry, continuation error/retry and terminal status. Acceptance: new cases fail against the initial-only feed and assert at most one active request per cursor with retained loaded items; assert successful focused Retry hands focus to the feed container (tabIndex -1) and terminal Load more hands focus to the end role=status message. Depends: T019/T020.

### Implementation for User Story 2

- [X] T022 [US2] Implement `src/features/explore/use-load-more.ts` using one synchronous cursor reservation for observer/button, query in-flight checks and observer cleanup. Cite [data-model.md — Entities](data-model.md#entities-and-relations) for `ExploreFeedPage.nextCursor`. Acceptance: null ends requests, duplicate triggers cannot cancel/restart loads, error pauses automatic work and manual continuation remains usable after duplicate-only pages. Depends: T021.
- [X] T023 [US2] Integrate continuation, Retry, empty/error/end UI into `src/features/explore/explore-feed.tsx`, `src/features/explore/feed-status.tsx`, and `src/features/explore/use-explore-feed.ts`. Acceptance: T021 passes, failed continuation retries the same cursor without dropping loaded content, status announcements and disabled controls follow the contract; successful focused Retry focuses the feed container and terminal Load more focuses the end status (both tabIndex -1). Depends: T022.
- [X] T024 [US2] Add committed-criteria switching, out-of-order/ignored-abort responses, request/observer unmount and Strict Mode trigger tests in `tests/integration/explore-feed.test.tsx`. Acceptance: older criteria never replace current content, cancelled requests are not user-facing failures, at most one active request per cursor exists, cancelled replay attempts may restart with only one accepted response and no duplicate items, and observers disconnect. Depends: T023.
- [X] T025 [US2] Complete signal consumption, post-await cancellation checks and criteria/cursor isolation in `src/features/explore/use-explore-feed.ts` and observer lifecycle in `src/features/explore/use-load-more.ts`. Acceptance: T024 passes with a cancellation-ignoring substitute; cache preserves pages/pageParams, cancelled continuation remains manually retriable and no stale mixed pages render. Depends: T024.

**Checkpoint**: US1+US2 can traverse/recover without duplicates; neither requires mutations to be exercised.
**Suggested commit**: `feat(explore): add guarded infinite loading and recovery` (T020–T025 with tests and map updates).

## Phase 5: User Story 3 — Like and save with trustworthy feedback (Priority: P1)

**Goal**: Immediate per-action optimistic state/count updates with independent concurrency, rollback and proven item isolation.
**Independent Test**: Hold and settle both action promises in controlled orders, force failure and retry, and inspect cache values/references and render deltas on unrelated items.

### Tests for User Story 3

- [X] T026 [P] [US3] Extend `tests/unit/explore/feed-cache.test.ts` for field-only prior capture, immutable optimistic patches, authoritative reconciliation and rollback across matching cached criteria/pages. Acceptance: untouched references survive, missing/evicted caches are not recreated, independent Like/Save fields are retained and zero counts remain valid. Depends: T019/T011.
- [X] T027 [P] [US3] Write `tests/integration/explore-interactions.test.tsx` for both actions' immediate updates, success/inverse toggles, rollback/retry, exact counts, accessible pressed/error state, same-tick duplicate guards, independent same-item actions and cross-item outcomes in both orders. Use a minimal hook harness for transaction cases and real controls for presentation cases. Acceptance: held promises expose optimism before settlement and repeated pending activation sends one request. Depends: T019/T011.

### Implementation for User Story 3

- [X] T028 [US3] Implement action snapshots/patch/reconcile/rollback helpers in `src/features/explore/feed-cache.ts`, citing [data-model.md — Entities](data-model.md#entities-and-relations) for `Content.likeCount`, `Content.isLiked`, `Content.saveCount`, `Content.isSaved`, `LikeResult.contentId`, `LikeResult.isLiked`, `LikeResult.likeCount`, `SaveResult.contentId`, `SaveResult.isSaved`, `SaveResult.saveCount`. Acceptance: T026 passes with functional field-only updates, result identity validation, unchanged pageParams/product maps and no whole-feed rollback. Depends: T026.
- [X] T029 [US3] Implement `src/features/explore/use-content-action.ts` using Query mutations and the shared coordinator; acquire the action guard before awaiting read cancellation, patch only after prior capture, reconcile/rollback before finally release, and disable automatic toggle retries. Acceptance: core T027 transaction cases pass, setup exceptions/unmount release locks and no component feedback runs after unmount. Depends: T027/T028/T011.
- [X] T030 [US3] Implement `src/features/explore/content-actions.tsx` and integrate into `src/features/explore/feed-item.tsx` with scoped pending/error state, counts, aria-pressed, stable test IDs and explicit Retry. Acceptance: all T027 user-facing assertions pass, only the pending item/action is disabled and independent actions remain usable; add an integration assertion that successful focused action Retry hands focus to the feed container (tabIndex -1). Depends: T029.
- [X] T031 [US3] Extend `tests/integration/explore-interactions.test.tsx` with pre-toggle stale snapshots, read-during-mutation, post-success stale reads, ignored cancellation, cache appearances across criteria, setup-failure cleanup and overlapping-mutation initial-query liveness. Acceptance: include mutation B cancelling the new active criteria read waiting behind mutation A; final unlock must resume it once, inactive criteria must not restart and cancelled continuation keeps a manual path. Depends: T025/T030.
- [X] T032 [US3] Connect coordinator revision/idle barriers, aborted stale-response rejection/reissue and final-unlock active initial/refetch resumption in `src/features/explore/use-explore-feed.ts`, `src/features/explore/use-content-action.ts`, and `src/features/explore/interaction-coordinator.ts`. Acceptance: T031 passes, no broad per-settlement invalidation erases pending independent actions, waiters/listeners clean up, no new entity store is introduced. Depends: T031.
- [X] T033 [US3] Write `tests/integration/explore-stability.test.tsx` with render instrumentation after Strict Mode baseline and reference checks for optimism/success/rollback across multiple items/pages. Acceptance: measure affected versus unrelated render deltas and expose any unstable entity/product/dependency prop boundary. Depends: T032.
- [X] T034 [US3] Enforce FeedItem memoization and stable linked-product/dependency props in `src/features/explore/feed-item.tsx`, `src/features/explore/feed-list.tsx`, and `src/features/explore/feed-cache.ts`. Acceptance: T033 proves zero unrelated-item render delta and untouched item/page/product/creator references; document concrete identity boundaries without blanket memoization. Depends: T033.

**Checkpoint**: All stories pass together; optimistic failures preserve independent successes, initial reads resume and unrelated items remain stable.
**Suggested commit**: `feat(interactions): add isolated optimistic like and save` (T026–T034 with tests). Split into cache/core/UI commits only if each is independently passing and coherent.

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: Record evidence, validate actual browser behavior, and complete this feature's delivery gates.

- [X] T035 Record actual per-item render deltas/reference assertions and every memoization justification in `docs/performance/explore-reference-stability.md`; link it from `docs/README.md`. Acceptance: distinguish measured results from future live-price obligations; show optimism/success/rollback evidence from T033. Depends: T034.
- [X] T036 Inspect the running app at 320px and 1280px following `specs/002-explore-feed-and-ui/quickstart.md`; fix responsive/media/focus/contrast/touch-target issues in the relevant `src/shared/ui/` and `src/features/explore/` components. Acceptance: keyboard load/retry/actions, no horizontal overflow, readable stock meanings and visible focus are actually checked and results recorded in the guide; explicitly record unavailable checks rather than claiming them. Depends: T035.
- [X] T037 Update `README.md`, `PROJECT_MAP.md`, and `specs/002-explore-feed-and-ui/quickstart.md` with actual paths, reproducible mock controls, state ownership, setup/check commands, performance link, implemented scope, limitations, deferred URL/live work and transparent AI/human review notes. Acceptance: local links resolve and no future requirement is claimed complete. Depends: T036.
- [X] T038 Review tracked/new/staged diffs, scan source component physical lines and prohibited constructs, then run `npm run typecheck`, `npm run lint`, `npm run test`, and `npm run build`; record exact outcomes and mark only verified tasks in `specs/002-explore-feed-and-ui/tasks.md`. Acceptance: all required checks pass, <=199 lines per component, zero explicit any or suppression comments, no hook bypass; failures block completion/commit. Depends: T037.

**Suggested commit**: `docs(explore): document verified feed behavior and performance` (T035–T038). Include focused regression fixes with their tests in separate passing scoped fix commits when warranted.

## Dependencies & Execution Order

```text
T001 -> T002 -> T003
                   -> T004 -> T005 -> {T006, T007, T008} -> T009
                   -> T010 -> T011
Phase 2 complete -> US1 (T012–T019) -> US2 (T020–T025)
                                    -> US3 core (T026–T030)
US2 + US3 core -> race/liveness (T031–T032) -> stability (T033–T034)
US1 + US2 + US3 -> evidence/browser/docs/gates (T035–T038)
```

All three stories are P1; the numbered order reflects integration dependencies. US1 is the smallest demonstrable MVP. US2's user experience depends on US1 presentation; US3's core tests/implementation can follow US1 independently of US2, but its final race checks require US2 lifecycle work. Each story has isolated deterministic test scenarios; independence does not mean duplicating the shared UI shell. Within each phase, obey explicit prerequisites and do not edit the same file concurrently.

## Parallel Examples

- **US1**: After Phase 2, T012 ProductCard tests and T013 initial-feed tests use separate files. Then T014 product implementation may proceed while initial-feed test details are completed. Integrate only after the referenced tests/contracts are ready.
- **US2**: T020 observer fixture can be prepared after Phase 2 while US1 implementation progresses; T021 waits for US1 and that fixture. Do not run T022/T023/T025 edits to the same hook concurrently.
- **US3**: After US1 and foundation, T026 pure-cache tests and T027 interaction integration tests are disjoint. T028 cache helpers and the US2 observer hook T022 are disjoint once their prerequisites pass; integration/race work waits for both.
- **Foundations**: T006 Button/Input, T007 status primitives and T008 media tests are disjoint after T005. T010/T011 coordinator work is independent of tokens/primitives after T003.

These are scheduling opportunities, not a requirement for multiple agents. Sequential execution is appropriate within the assessment window.

## Requirement and Outcome Coverage

| Spec | Tasks | Proof |
| --- | --- | --- |
| FR-001–003, SC-003 | T004–T009, T012–T015, T030, T036 | Primitives, stable IDs, keyboard/disabled/ARIA, stock text, actual browser layout/focus/contrast |
| FR-004, SC-002 | T012–T019 | First 20, creator/media/all linked products, eight product fields and fallback price formatting |
| FR-005–006, SC-001/005 | T020–T025 | 20+16, deduplication, simultaneous triggers, fallback loading, empty/error/retry/end |
| FR-007–008, SC-002 | T012/T014 | ProductCard complete fields, three stock statuses, small independent fallback price boundary |
| FR-009–010, SC-004 | T010–T011, T026–T032 | Correct transaction fields, guards, cancellation, authoritative counts, independent rollback |
| FR-011, SC-006 | T016, T033–T035 | Untouched identities, zero unrelated-item renders, concrete memoization evidence |
| FR-012–013, SC-006 | T024–T025, T031–T032, T038 | Out-of-order/ignored-abort safety, liveness, deterministic tests and real delivery checks |

## Implementation Strategy

Complete foundation, then deliver US1 as the MVP. Add US2 continuation/recovery and US3 engagement incrementally, running all existing tests at each coherent checkpoint. Do not expand into search UI, URL debounce/navigation, live-price subscription/store/reconnect, checkout, or profiles. Those remain later features.

Before every staging/commit action review git diff including new files and staged diff, verify line/prohibited-construct constraints, and pass typecheck/lint/test. A task may be completed without an immediate commit; group related tasks with their tests into the suggested atomic commits. Production build is required before delivery and by the existing pre-push hook; no push is requested here. Mark tasks only after their acceptance checks pass, with honest notes for incomplete manual checks. This file authorizes no claim that implementation or planned tests already exist.

## Completion evidence

2026-12-06: npm run typecheck, npm run lint, npm run test (118 tests / 15 files), and npm run build all passed. Source component line caps, prohibited constructs, local links and git diff --check passed. Production Chrome checks at 320px and 1280px passed keyboard actions/retries, focus handoffs, layout overflow, target sizing and visible focus; viewport screenshots were visually inspected by Codex. See docs/performance/explore-reference-stability.md and quickstart.md for measurements and review limitations. No implementation commit, push, Playwright suite, independent human review or clean-clone validation is claimed by this run.

## UI polish follow-up
- [x] Polish existing UI presentation and compatible controls; verify updated visible-ID and price-copy assertions plus category pills. Suggested commit: feat(ui): polish Explore controls and cards.
- [x] Pass typecheck, lint, test and build; recapture six screen-shots and review mobile/desktop layouts. Suggested commit: docs(ui): record polish verification and screenshots.

## Desktop masonry follow-up
- [x] Implement responsive parity columns and verify append identity/mobile order without changing state contracts. Suggested commit: feat(ui): stack desktop feed in stable masonry columns.
- [x] Pass typecheck, lint, test, build and refresh desktop full-feed/interactions screenshots. Suggested commit: docs(ui): record masonry layout verification.
# Dark mode extension tasks

- [x] DM01 (first): Implement typed theme bootstrap/provider/hook and accessible
  header toggle. Acceptance: preference precedence, pre-paint class, hydration,
  persistence and lifecycle tests. Suggested commit: `feat(theme): add persistent accessible theme switching`.
- [x] DM02 (after DM01): Add semantic dark surfaces and readable semantic states.
  Acceptance: solid card/input/error surfaces, blurred toolbar, active action and
  badge contrast in both themes. Suggested commit: `feat(theme): style dark explore surfaces`.
- [x] DM03 (after DM01/DM02): Verify zero theme-induced feed/price renders and
  unchanged cache/store references; run typecheck/lint/tests/build, source audit,
  production browser checks and requested screenshots. Update README/map/evidence.
  Suggested commit: `test(theme): verify hydration contrast and render isolation`.

Verified 2026-12-07: typecheck, lint, 188 tests across 32 files and production
build passed. Source audit and diff whitespace checks passed. Production Chrome
checks and both exact-size screenshots completed; see
`docs/performance/dark-mode.md`. Changes remain unstaged and uncommitted.

# Browser acceptance extension tasks

- [x] E2E01: Configure Playwright, install dependency/browser, isolate Vitest,
  ignore artifacts. Acceptance: both viewport projects discovered, strict checks
  pass. Suggested commit: `test(e2e): configure isolated browser projects`.
- [x] E2E02 (after E2E01): Implement modular browser journeys with shared console
  and page-error enforcement. Acceptance: feed/pagination, pending Like/Save,
  search/category/reload/reset, live prices, dark persistence and overflow pass
  in both projects. Suggested commit: `test(e2e): cover Explore browser journeys`.
- [x] E2E03 (after E2E02): Update README/map and run typecheck, lint, Vitest,
  production build and E2E. Review all diffs and source constraints; report actual
  results/status without staging or committing. Suggested commit:
  `docs(e2e): document browser setup and verification`.

Verified 2026-12-07 on test/playwright-e2e: typecheck, lint, Vitest (188/188,
32 files), build and E2E (12/12, 22.4s) passed. Browser error guards recorded zero
console/page errors; Next development LCP warnings remain informational. Bundled
Chromium installation was blocked by regional HTTP 403, so E2E used installed
Chrome through PLAYWRIGHT_CHANNEL=chrome; bundled Chromium was not executed.
An initial run reused a stale dev server and failed HMR; restarting that server
resolved it. Test development also corrected a search count and clock scheduling.
Diff/source audits passed. Changes remain unstaged and uncommitted.
