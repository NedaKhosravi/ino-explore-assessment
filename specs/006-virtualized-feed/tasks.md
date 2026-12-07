# Tasks: 05 — Virtualized Explore Feed

**Input**: [spec.md](spec.md), [plan.md](plan.md), [research.md](research.md), [data-model.md](data-model.md), [UI contract](contracts/windowed-feed.md), [validation guide](quickstart.md).
**Branch**: `feat/virtualized-feed` | **Created**: 2026-12-07
**Prerequisites**: Approved project rules/constitution and prepared design artifacts. All tasks below are verified complete; outcomes and representation refinements are recorded in quickstart.md.
**Tests**: Required by the feature. Write behavioral tests first, observe the relevant failure, then implement; commit passing tests with their behavior, never a failing intermediate state.

## Format and execution rules

`- [ ] Tnnn [P?] [USn?] Action with exact repository-relative path`. `[P]` permits independent work only after listed prerequisites; it does not request agents. Story labels map to the three P1 stories in spec.md. Model citations below use the exact conceptual entity/field display names from [data-model.md](data-model.md#presentation-contracts); select TypeScript identifiers in the implementing modules without changing constraints.

Before every staging/commit: inspect tracked/new/staged diffs; keep every source file below 200 physical lines, no explicit `any` types or `eslint-disable`, and run/pass typecheck, lint and all unit/integration tests. Split modules/suites/helpers before the cap; keep PROJECT_MAP current when paths land. Suggested messages are logical groups, not permission to commit incomplete work. Run build before delivery/push and never bypass Husky.

## Phase 1: Setup

**Purpose**: Verify the selected design and prepare the pinned dependency without upgrading the framework.

- [X] T001 Confirm `feat/virtualized-feed` and local feature selection, review `AGENTS.md`, `.specify/memory/constitution.md`, `specs/006-virtualized-feed/{spec,plan,research}.md`, and installed Next server/client guides under `node_modules/next/dist/docs/`; record current typecheck/lint/test baseline in `specs/006-virtualized-feed/quickstart.md` before source changes.
- [X] T002 Install exact `@tanstack/react-virtual@3.14.32` into `package.json` and `package-lock.json`; verify its installed window hooks, measurement, range extraction and adjustment signatures against `specs/006-virtualized-feed/research.md`, including React 19 adapter options. Preserve all existing dependency versions; reconcile any API discrepancy in the plan before integration.

**Acceptance**: The locked package exposes the planned APIs and the existing verification scripts pass. Suggested commit: `chore(explore): add the window virtualizer dependency`.

## Phase 2: Foundational contracts and fixtures

**Purpose**: Shared typed contracts and deterministic measured-path tooling. Blocks story implementation.

- [X] T003 Define readonly presentation contracts in `src/features/explore/feed-window-types.ts`, reusing domain types; implement `Layout scope.normalized criteria key`, `Layout scope.width`, `Layout scope.column count 1 or 2`, and `Layout scope.generation` from [data-model.md](data-model.md#presentation-contracts), and typed geometry/range/anchor/focus descriptor boundaries without introducing server/URL copies.
- [X] T004 [P] Create test-only distinct 36/360-item, resolvable-content fixtures in `tests/helpers/large-feed.ts` using public repository contracts; vary caption/product counts and provide 400–1200px measurement expectations without changing production seeds or importing fixtures into UI.
- [X] T005 [P] Build controlled window offsets, element rects, ResizeObserver/media-query notifications, delayed measurement and frame/listener accounting in `tests/helpers/feed-geometry.ts`; restore all globals and expose teardown counters. Drive the real virtualizer, never stub its rendered range; leave ordinary jsdom suites on the no-layout fallback.

**Acceptance**: Fixtures resolve all references and geometry controls can deterministically advance/release observations. T004/T005 depend on T003 and can proceed independently. Suggested commit with corresponding consumers/tests: `test(explore): add deterministic window geometry fixtures`.

## Phase 3: User Story 1 — Browse a long feed smoothly (P1; first demonstrable slice)

**Goal**: Bounded variable-height window rendering with stable responsive parity and reading anchors.
**Independent test**: At both specified viewports, load 36/360 controlled cards, traverse both directions, append and resize cards; enforce SC-001/002 without mocking the virtualizer.

### Tests first

- [X] T006 [P] [US1] Add pure mapping/range/extent tests in `tests/unit/explore/feed-window-layout.test.ts` for single-column order, parity membership, local/global index conversion, unique sorted IDs, invalid measurements and max column extent; require stable membership after append.
- [X] T007 [P] [US1] Add measured integration cases in `tests/integration/virtualized-feed.test.tsx` for 36/360 cards at 390×844 and 1280×800: at most 24 mounted plus the specified focus exception, complete forward/reverse reachability, delayed heights/media, no overlaps/blank settled gaps, stable keyed nodes across append and at most 2px settled anchor movement. Extend the suite incrementally as implementations land.
- [X] T008 [P] [US1] Add initial server/hydration and unavailable-layout fallback cases in `tests/integration/virtualized-feed-hydration.test.tsx`; assert matching first markup, no recoverable errors, readable discoveries with absent/zero measurements, desktop fallback even/odd parity masonry and a single mobile stack, and positive-geometry activation separately.

### Implementation

- [X] T009 [US1] Implement pure parity/index mapping, sorted range merging and total-height helpers in `src/features/explore/feed-window-layout.ts`; resolve `Measured item.content ID`, `Measured item.column/local/global index`, `Measured item.finite nonnegative start`, `Measured item.positive height`, and `Column extent.finite nonnegative total height` from [data-model.md](data-model.md#presentation-contracts). Pass T006 without changing FeedRow references.
- [X] T010 [US1] Implement `src/features/explore/use-feed-geometry.ts` for `Geometry.positive viewport height/list width`, `Geometry.finite document origin`, and `Geometry.measurement-ready flag` from [data-model.md](data-model.md#presentation-contracts); observe list width/origin, preceding banner layout and breakpoint changes, gate post-mount activation, invalidate incompatible caches and clean up observers/listeners/frames.
- [X] T011 [US1] Implement `src/features/explore/use-feed-window.ts` with two unconditional single-lane window hooks, stable content keys, column-local measurement refs, scrollMargin subtraction, gap 20 and initial overscan 3; mobile disables the second sequence. Implement `Rendering range.ordinary measured IDs plus zero/one pinned ID` from [data-model.md](data-model.md#presentation-contracts), reject obsolete IDs and clamp deep-scroll ranges. Disable competing instance corrections and retain ID measurements across append.
- [X] T012 [US1] Implement one correction owner in `src/features/explore/use-feed-anchor.ts` for `Anchor.content ID`, `Anchor.prior viewport top`, `Anchor.geometry generation`, and `Anchor.user-scroll revision` from [data-model.md](data-model.md#presentation-contracts); batch measurements, correct once per revision after layout, suppress self-generated scroll feedback, cancel stale work, and do not correct explicit scroll/criteria/viewport changes.
- [X] T013 [US1] Compose the hooks in `src/features/explore/feed-list.tsx` with one globally ordered semantic list, stable ID-keyed wrappers, measured absolute positioning and max-column spacer. Preserve matching responsive non-virtualized initial/fallback markup with desktop even/odd parity columns and a single mobile stack; use desktop columnWidth = (listWidth - 20) / 2 pixels and second-column left = columnWidth + 20 (mobile full width, left = 0); preserve product/item IDs and row props; prevent browser anchor competition. Keep geometry props outside `FeedItem` and avoid duplicate responsive trees.
- [X] T014 [US1] Adapt `tests/unit/explore/feed-list.test.tsx` to assert visual parity/identity rather than internal column wrappers, retain responsive cleanup and all-ID fallback coverage, and extend `tests/integration/virtualized-feed.test.tsx` with width/breakpoint changes and measured Strict Mode cleanup; prove zero lingering geometry resources or stale corrections.
- [X] T015 [US1] Run T006–T014 checks and full typecheck/lint/test, inspect hygiene, and record actual bound/anchor/append results in `specs/006-virtualized-feed/quickstart.md`; update new path statuses in `PROJECT_MAP.md`. Do not describe this partial story as completed feature delivery.

**Checkpoint**: US1 geometry/fallback acceptance passes independently with controlled data. Full release still requires US2/US3. Suggested commit groups: `feat(explore): window the dynamically measured masonry feed` and `fix(explore): coordinate reading anchors across columns`, each with relevant passing tests.

## Phase 4: User Story 2 — Continue and recover without losing context (P1)

**Goal**: Preserve pagination, criteria isolation and existing continuation focus behavior on the measured path.
**Independent test**: With windowing active, finish automatic/manual pagination, recover errors, exercise deep-scroll criteria/history changes, and verify exact request/cursor/focus outcomes.

### Tests first

- [X] T016 [P] [US2] Extend `tests/integration/virtualized-feed.test.tsx` with the 20+16 request contract, overlapping automatic/manual triggers, duplicate-only/empty terminal pages, cursor errors/retries, taller-column sentinel placement and reliable end status; assert retained loaded content through traversal rather than total simultaneous DOM counts.
- [X] T017 [P] [US2] Add deep-scroll measured criteria replacement to `tests/integration/explore-criteria.test.tsx` and retain navigation/race coverage in `tests/integration/search-navigation.test.tsx` and `tests/integration/search-races.test.tsx`; prove fresh first-page position, clamped current render IDs, no mixed pages/forced scroll and ignored-cancellation protection.
- [X] T018 [P] [US2] Extend `tests/integration/explore-feed.test.tsx` for focused Retry-to-feed and terminal Load-more-to-end while windowing is active; retain loading/empty/error announcements, usable content on continuation failure and manual fallback when observation is unavailable.

### Implementation

- [X] T019 [US2] Pass the normalized exact criteria identity from `src/features/explore/explore-feed-results.tsx` into `src/features/explore/feed-list.tsx`; apply the model's layout-scope invalidation and cancel pending anchor/focus work on replacement without recreating shared providers, moving search focus, writing URL state or forcing top scroll (see [data-model.md](data-model.md#layout-transitions)).
- [X] T020 [US2] Keep sentinel and continuation UI after the full virtual extent in `src/features/explore/explore-feed-results.tsx`; adjust `src/features/explore/use-load-more.ts` or `src/features/explore/use-feed-focus.ts` only where T016/T018 expose an integration defect, preserving existing cursor/in-flight/offline guards and focus intent. Do not introduce a second pagination authority or auto-drain pages.
- [X] T021 [US2] Verify T016–T020 and all existing search/feed tests, run full commit gates, and record measured pagination/criteria/focus outcomes in `specs/006-virtualized-feed/quickstart.md`; confirm no criteria or loading changes in the public UI contract.

**Checkpoint**: US2 acceptance passes against the US1 renderer; it does not depend on new price/mutation architecture. Suggested commit: `fix(explore): preserve pagination and criteria through windowing`.

## Phase 5: User Story 3 — Keep interactions and recovery trustworthy (P1)

**Goal**: Preserve mutation feedback, focus, live isolation, themes and offline/lifecycle guarantees across virtual unmounts.
**Independent test**: Scroll pending/focused cards out and back while settling controlled events, then check counts/errors/focus, real-boundary render/reference deltas, theme/offline behavior and complete cleanup.

### Tests first

- [X] T022 [P] [US3] Add `tests/unit/explore/action-feedback-store.test.ts` for key-scoped errors, boolean selector stability, no-op reference preservation, clear-on-retry/success, independent action keys and idempotent terminal disposal rejecting late writes.
- [X] T023 [P] [US3] Add `tests/integration/virtualized-feed-interactions.test.tsx` for both Like/Save success/failure while cards are absent, remount before/after settlement, repeat guards, concurrent action/item completion orders, scoped rollback and actionable retry, including offline blocked attempts and session disposal.
- [X] T024 [P] [US3] Add `tests/integration/virtualized-feed-focus.test.tsx` for one offscreen pin, forward/reverse boundary traversal, disabled/no-enabled-control targets, native in-card/video behavior, true boundary exits and obsolete-target cancellation; assert accurate list positions, IDs and no lost document focus/traps.
- [X] T025 [P] [US3] Add `tests/integration/virtualized-feed-isolation.test.tsx` using `tests/helpers/price-render-probes.tsx` around real boundaries at a settled measured viewport; cover repeated products, hidden-price remount, price/status/action render deltas, unchanged cache/price references and unchanged stream subscription counts during scrolling.
- [X] T026 [P] [US3] Extend `tests/integration/virtualized-feed-hydration.test.tsx` with pending observer/measurement/focus teardown under Strict Mode and obsolete callbacks; distinguish owned virtualizer frames/listeners from shared stream ownership and retain no-layout fallback assertions.
- [X] T027 [P] [US3] Extend `tests/integration/offline-actions.test.tsx` and `tests/integration/price-render-isolation.test.tsx` for measured-card remounts across theme/connectivity transitions; retain offline guard/recovery/cache identity guarantees and existing theme hydration, worker registration and caching-exclusion suites without changing production worker scope.

### Implementation

- [X] T028 [US3] Implement a coordinator-session vanilla Zustand failure store in `src/features/explore/action-feedback-store.ts` for `Action failure feedback.readonly error flags keyed by content ID/action` from [data-model.md](data-model.md#presentation-contracts); provide key-local set/clear and guarded disposal, with stable no-op roots and no duplicated entities/counts/locks.
- [X] T029 [US3] Own the stable feedback-store handle in `src/features/explore/interaction-coordinator.ts`, retain existing lock/revision/waiter semantics, and dispose the store with its session owner; expose no list-wide subscription. Extend relevant lifecycle assertions in `tests/unit/explore/interaction-coordinator.test.ts`.
- [X] T030 [US3] Settle shared feedback from transaction lifetime in `src/features/explore/action-transaction.ts`, clearing only the permitted action's key on start/success and recording failure after field rollback; preserve release-in-finally, stale-read protection, independent action updates and disposal guards from [data-model.md](data-model.md#action-feedback-transitions).
- [X] T031 [US3] Replace mount-local failure state in `src/features/explore/use-content-action.ts` with a per-key primitive selector; retain lock subscription, synchronous online/repeat guard and explicit retry/focus behavior in `src/features/explore/content-actions.tsx`. Card unmount must only unsubscribe, not cancel transactions or erase shared feedback.
- [X] T032 [US3] Implement `src/features/explore/use-feed-window-focus.ts` and wire `src/features/explore/feed-list.tsx` / `src/features/explore/use-feed-window.ts` for `Focus transfer.target content ID`, `Focus transfer.forward/backward edge`, `Focus transfer.request generation`, and the rendering-range pin from [data-model.md](data-model.md#presentation-contracts); mount/reveal/focus logical targets after layout, allow native within-card/boundary exits, keep one settled exception and cancel obsolete work.
- [X] T033 [US3] Pass T022–T032 plus all existing interaction, price, theme, offline and lifecycle suites; fix defects at their owning boundaries without blanket memoization, run commit gates, and record render/reference/resource outcomes in `specs/006-virtualized-feed/quickstart.md`.

**Checkpoint**: All three stories pass, including original guarantees. Suggested atomic groups: `fix(explore): retain action feedback across virtual unmounts`, `feat(explore): preserve keyboard traversal across feed windows`, and `test(explore): prove measured feed update isolation`; include relevant tests with implementation.

## Phase 6: Browser verification, evidence and delivery

**Purpose**: Verify real browser layout and all original journeys, then document completed behavior honestly.

- [X] T034 Adapt `e2e/helpers.ts` to detect feed readiness without requiring 20 simultaneous articles and add bounded window-scrolling traversal/ID collection helpers; preserve existing clock control and console/page-error guards. Split a focused helper if needed and register its path in `PROJECT_MAP.md`.
- [X] T035 Adapt `e2e/explore.spec.ts` and `e2e/offline.spec.ts` to traversal-based loaded-result assertions; retain all 16 recorded baseline desktop/mobile journeys covering product fields, optimistic states, URL reload, emptiness/reset, live-node identity, persistence, offline recovery and install metadata. Do not replace substantive assertions with mere visibility checks.
- [X] T036 Add `e2e/virtualized-feed.spec.ts` for actual window scrolling in both Chrome projects, forward/reverse default-36-ID traversal, settled mounted bounds, parity/append node stability, delayed variable-height layout/anchor tolerance, resize, keyboard focus and no overflow; supplement with browser-test-only controlled height fixtures without shipped debug controls.
- [X] T037 Run `npm run typecheck`, `npm run lint`, `npm run test`, Chrome `npm run test:e2e` using `PLAYWRIGHT_CHANNEL=chrome`, and `npm run build`; inspect source line caps/prohibited constructs and fix failures before delivery. Record exact outcomes/counts and candidate revision in `specs/006-virtualized-feed/quickstart.md`; existing 203 unit/16 browser cases remain covered alongside new cases.
- [X] T038 Launch the successful production build and verify hydration plus online/offline worker navigation fallback/recovery at both reference viewports; capture actual runtime/hydration errors, expected retained state and no duplicate streams. Record results in `specs/006-virtualized-feed/quickstart.md` and close only after no new errors.
- [X] T039 Write actual bound/anchor/render/reference/cleanup evidence and memoization rationale in `docs/performance/feed-virtualization.md`; update `README.md` Performance/Known Limitations and `PROJECT_MAP.md` from planned to implemented paths. Explain unwindowed fallback, one focus exception, Query/geometry memory, local media remount behavior, remaining limitations and actual AI/human review contributions.
- [X] T040 Review `specs/006-virtualized-feed/{spec,plan,tasks,quickstart}.md`, `README.md` and `PROJECT_MAP.md` against the final implementation, reconcile material design deviations before marking tasks complete, then rerun required commit gates for final documentation changes. Review all new/tracked/staged diffs and record final evidence without implying unrun checks passed.

**Checkpoint**: All stories, browser journeys, quality gates and verified delivery documentation are complete. Suggested final commits: `test(explore): verify virtualized scrolling in Chrome` and `docs(explore): record virtualized feed performance evidence`.

## Dependencies and execution order

```text
T001 → T002 → T003 → (T004 || T005)
  → US1: (T006 || T007 || T008) → T009 → T010 → T011 → T012 → T013 → T014 → T015
  → US2: (T016 || T017 || T018) → T019 → T020 → T021
  → US3: (T022 || T023 || T024 || T025 || T026 || T027)
       → T028 → T029 → T030 → T031 → T032 → T033
  → T034 → T035 → T036 → T037 → T038 → T039 → T040
```

US1 depends only on foundation; US2 and US3 require its measured renderer. US3 scenarios can be developed on US1 with controlled repositories, but planned integration is serial after US2 to avoid edits colliding in FeedList/results and shared suites. Tests may be written as separate cases before implementations, but checkpoint completion requires passing outcomes. T015/T021/T033 and final checks must run after all relevant mutations, never in parallel with edits they verify.

### Parallel examples by story

- US1: T006 pure layout tests, T007 measured traversal tests, and T008 hydration tests touch separate suites after fixtures are ready. Keep T014's later edits sequential.
- US2: T016 pagination cases, T017 criteria/navigation races, and T018 existing focus cases touch distinct suites. Integrate changes to results/load/focus hooks serially.
- US3: T022–T027 are distinct test workstreams; T025/T027 may share read-only probes but must not concurrently edit that helper. Implement feedback ownership before action settlement and focus wiring.

These are scheduling opportunities, not instructions to spawn agents. Shared-file edits and all git operations remain sequential.

## Requirement coverage

| Requirements/outcomes | Tasks |
| --- | --- |
| FR-001–003, SC-001–002: bounded DOM, variable heights, masonry, anchor | T003–T015, T036 |
| FR-004/008, SC-003: pagination, URL/criteria, retries/end | T016–T021, T034–T036 |
| FR-005, SC-005: IDs/accessibility/focus | T013–T014, T018, T024, T032, T036 |
| FR-006, SC-004: optimistic mutation/remount/isolation | T022–T023, T025, T028–T031, T033 |
| FR-007, SC-004: hidden prices, zero unrelated renders/references | T025, T027, T033, T035–T036 |
| FR-009, SC-005: SSR and no-layout fallback | T008, T010, T013, T026, T038 |
| FR-010, SC-005: theme/offline/PWA preservation | T027, T033, T035, T038 |
| FR-011–012, SC-006: automated evidence, hygiene and delivery docs | T005–T008, T014–T018, T022–T027, T034–T040 |

## Implementation strategy

Finish setup/foundation, then US1 as the first demonstrable slice; its measurable geometry/fallback proof is the suggested MVP scope for review. It is not approval to ship without US2/US3 preservation guarantees. Progress through the story checkpoints sequentially, keep failures reproducible, and commit tests with each complete passing change. Finish with actual Chrome/production checks and evidence; never mark tasks complete merely because files exist.

**Generation summary**: 40 tasks: setup 2, foundation 3, US1 10, US2 6, US3 12, cross-cutting 7. All three stories are P1; 14 `[P]` tasks identify independent test/fixture work. No implementation tasks have been executed by task generation.

## Completion record (2026-12-08)

All 40 tasks are complete in the working tree. Final gates: typecheck and lint pass; 228 unit/integration tests across 47 files pass (68.97s); 20 Chrome desktop/mobile E2E cases pass (38.7s); production build and production offline/responsive-fallback smoke pass. Source maximum: 127 physical lines under src; no prohibited constructs. See quickstart.md and docs/performance/feed-virtualization.md for exact evidence.

Test organization refinements: dynamic layout and pagination/criteria cases were split into virtualized-feed-layout.test.tsx and virtualized-feed-pagination.test.tsx. Strict Mode geometry cleanup is in the layout suite, focus cleanup in the focus suite, and obsolete session callbacks in the isolation/lifecycle suites; the hydration suite retains matching-markup and unavailable-measurement cases. Existing real render/reference probes run in both fallback and measured modes. Implementation remains uncommitted for review; suggested commit groups above are guidance, not claims that commits were made.