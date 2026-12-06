# Tasks: 03 — Search and URL Sync

**Input**: Design documents in `specs/003-search-and-url-sync/`.
**Prerequisites**: [plan.md](plan.md), [spec.md](spec.md), [research.md](research.md), [data-model.md](data-model.md), [contracts/search-and-feed.md](contracts/search-and-feed.md), and [quickstart.md](quickstart.md).
**Branch**: `feat/search-and-url-sync`
**Tests**: Required by FR-010 and AGENTS.md. Write requested behavior tests first and observe the relevant failure before implementing; finish each logical change with passing checks. Existing coverage may already pass and must remain enabled.
**Organization**: Setup → foundation → US1 → US2 → US3 → final validation. All stories are P1; the order follows the spec. Nothing below is implemented or verified by generating this file.

## Format: `[ID] [P?] [Story] Description`

- Every task uses an unchecked box, sequential ID, exact file paths, and a story label only within a story phase.
- `[P]` identifies separate-file work that can proceed alongside the stated peers once prerequisites are complete. It does not authorize delegation or concurrent edits to shared files.
- Field citations resolve to the exact entity/field labels in the [data model ownership table](data-model.md#ownership-and-contracts); normalization and transitions in that document govern their behavior.
- Keep each introduced/changed source file at most 199 physical lines, strict types, zero explicit `any`, and zero `eslint-disable` comments. Preserve layering, stable IDs, keyboard/ARIA/focus, explicit pointer/disabled cursors, and actual disabled behavior throughout.

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Confirm the existing project and active feature; do not reinitialize dependencies or tooling.

- [ ] T001 Confirm `.specify/feature.json` selects this feature and `git branch --show-current` is `feat/search-and-url-sync`; review `AGENTS.md`, `.specify/memory/constitution.md`, and `PROJECT_MAP.md`, run existing typecheck/lint/tests, and record actual baseline results in `specs/003-search-and-url-sync/quickstart.md`. Acceptance: correct feature/branch and no unexplained baseline failures.
- [ ] T002 Read installed `node_modules/next/dist/docs/app/api-reference/functions/use-search-params.md` and `node_modules/next/dist/docs/app/api-reference/functions/use-router.md`; check planned changes against `specs/003-search-and-url-sync/research.md` and `contracts/search-and-feed.md`. Acceptance: confirm Suspense, replace/scroll behavior, and public boundaries before writing application code; resolve material drift in those design documents first.

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Establish URL parsing, a controllable navigation boundary, and a behavior-preserving feed extraction. Depends on T001–T002; finish before story work.

- [ ] T003 [P] Add parser/serializer tests in `tests/unit/search/search-params.test.ts` for trim/case preservation, valid/invalid/empty categories, first duplicate values, owned-parameter cleanup, Unicode/reserved characters, no bare question mark, and unrelated params/hash preservation. Acceptance: assertions match `specs/003-search-and-url-sync/data-model.md` normalization and demonstrate failures before T004.
- [ ] T004 Implement typed criteria and pure URL parsing/serialization in `src/features/search/types.ts` and `src/features/search/search-params.ts`, using public data categories and no seed imports. Implement constraints from [data-model.md](data-model.md#ownership-and-contracts): `Committed criteria.query`, `Committed criteria.category`, `URL criteria.q`, and `URL criteria.category`. Acceptance: T003 passes; results are structurally compatible with public ExploreCriteria and serializers are idempotent. Depends on T003.
- [ ] T005 [P] Add `tests/helpers/navigation-driver.tsx` to expose controlled Next search params/path/router replacements, delayed own acknowledgements, and popstate/history restoration with explicit cleanup. Acceptance: later tests can inspect href/scroll options and separately trigger a replacement request versus URL acknowledgement; reuse deferred repository helpers from `tests/helpers/explore-driver.tsx`.
- [ ] T006 [P] Extract existing query/feed presentation into `src/features/explore/explore-feed-results.tsx` and retain `src/features/explore/explore-feed.tsx` as the public wrapper; add the optional successful-empty presentation slot from `specs/003-search-and-url-sync/contracts/search-and-feed.md`. Acceptance: absent slot preserves all current states, retry/focus behavior, public imports, and existing feed/interaction/reference tests; no new query preparation behavior yet.

**Checkpoint**: T003/T005/T006 are separate-file opportunities; T004 follows T003. Foundation is complete when all four pass their checks. Do not commit failing test-only intermediate states.

## Phase 3: User Story 1 — Find Relevant Discoveries (Priority: P1, MVP)

**Goal**: Search each supported field and combine it with categories through usable persistent controls.
**Independent Test**: Type a rapid burst, inspect 299/300 ms timing, select every category/All, clear search, and compare repository-backed results for caption/creator/product matches. No history or empty-reset workflow is needed to demonstrate this story.

### Tests first

- [ ] T007 [P] [US1] Add controlled UI tests in `tests/unit/search/search-controls.test.tsx` for labeled Input/select, all categories/All, explicit stable contract IDs, clear-search accessible name, disabled click behavior/cursor precedence, keyboard focus, and controls usable during loading. Acceptance: cover each control contract without duplicating implementation logic.
- [ ] T008 [P] [US1] Add fake-timer hook tests in `tests/unit/search/search-draft.test.tsx` for immediate draft edits, 299/300 ms boundary, bursts, clear-search invalidation, category selection preserving the original deadline, and unmount cleanup. Acceptance: only the latest valid draft requests commitment and a timer cannot restore cleared text.
- [ ] T009 [P] [US1] Add repository-backed search/category tests in `tests/integration/search-and-url-sync.test.tsx` using `tests/helpers/navigation-driver.tsx`; cover each searchable field independently, case/whitespace, each category/All, AND matching across different linked products, complete linked-product visibility, one final URL replace per burst, and no new request/reset for an equivalent normalized key. Acceptance: expected content IDs are exact, not merely nonempty.

### Implementation

- [ ] T010 [US1] Implement local draft/debounce behavior in `src/features/search/use-search-draft.ts` per [data-model.md](data-model.md#ownership-and-contracts): `Search draft.draft`, `Draft lifecycle.Timer handle`, `Draft lifecycle.monotonic generation`, and `Draft lifecycle.deadline`. Acceptance: T008 passes with one live timer, generation-safe reset/disposal, and no category snapshot captured by the timer. Depends on T008.
- [ ] T011 [P] [US1] Implement `src/features/search/search-controls.tsx` with shared Input/Button, a native labeled category select, the controlled props in `src/features/search/types.ts`, and contract test identities. Acceptance: T007 passes, native disabled behavior agrees with styling, labels/focus/touch targets are present, and no repository/router work occurs in presentation. Depends on T007 and foundation; can proceed alongside T010.
- [ ] T012 [US1] Implement initial URL-derived criteria and ordinary search/category/clear-search replacement in `src/features/search/use-search-criteria.ts`, composing parser and draft helper with router.replace and scroll:false. Apply [data-model.md](data-model.md#ownership-and-contracts): `Navigation intent.Destination href`, `Navigation intent.own-write revision`, `Navigation intent.navigation generation`, and `Navigation intent.latest intended category`. Acceptance: own category acknowledgements preserve pending text/deadline; later edits survive earlier own search acknowledgements; timer expiry combines the draft with latest category intent. Depends on T004/T005/T010.
- [ ] T013 [US1] Export Search's public controls/hook/types from `src/features/search/index.ts`, integrate them above Explore in `src/app/explore-client.tsx`, and wrap the URL-aware subtree with Suspense in `src/app/page.tsx`. Acceptance: first criteria come directly from URL before feed mount, input survives criteria renders, repository/coordinator session is not recreated, and T009 plus current app tests pass. Depends on T011–T012; update existing app test navigation setup in `tests/integration/app.test.tsx` as needed without weakening assertions.
- [ ] T014 [US1] Verify the story independently using T007–T009 and existing suites; review tracked/new/staged diffs and source constraints, pass `npm run typecheck`, `npm run lint`, and `npm run test`, and record actual results in `specs/003-search-and-url-sync/quickstart.md`. Acceptance: all US1 scenarios pass and any evidence edit receives renewed pre-commit verification. Suggested logical commit after passing gates: `feat(search): add debounced search and category controls`.

**Checkpoint**: US1 is a demonstrable discovery MVP. It is not complete feature acceptance: cached revisits, history races, and empty reset still require US2/US3.

## Phase 4: User Story 2 — Trust Results Through Rapid Changes (Priority: P1)

**Goal**: No mixed or obsolete results, with first-page-only criteria re-entry and preserved existing interaction safety.
**Independent Test**: Supply criteria directly to Explore without search controls; hold old initial/continuation responses, change criteria, revisit a paginated cache immediately, then settle old successes/failures after current results.

### Tests first

- [ ] T015 [P] [US2] Extend `tests/integration/explore-feed.test.tsx` with changed-criteria page reset, cached A→B→A without advancing GC timers, A return while B preparation is pending, unchanged-key pagination retention, and rendered-frame assertions excluding cached continuation flashes. Acceptance: every changed criterion's first read has cursor:null/limit:20; preparation preserves retained page0/entity references and aligns pages/pageParams.
- [ ] T016 [P] [US2] Add controlled response races in `tests/integration/search-races.test.tsx` for obsolete initial and continuation successes/failures after new results, ignored cancellation, delivered abort signals, and unmount/Strict Mode preparation disposal. Acceptance: zero obsolete items/status/errors publish, cancelled reads show no actionable failure, and only the current entry becomes ready.
- [ ] T017 [P] [US2] Extend `tests/integration/explore-interactions.test.tsx` for Like/Save success/rollback while criteria change or return, a retained first-page optimistic item, a discarded continuation snapshot, and current-key resumption after conflicting mutation cancellation. Acceptance: authoritative/independent fields survive, removed pages never revive, and no unrelated item is patched or rendered.

### Implementation

- [ ] T018 [US2] Implement `src/features/explore/use-feed-criteria.ts` using exact-target cancellation with revert:false, immutable first-page preparation and generation/entry-safe readiness. Implement [data-model.md](data-model.md#ownership-and-contracts): `Feed preparation.Normalized identity`, `Feed preparation.entry token`, `Feed preparation.effect generation`, `Feed preparation.ready token`, and `Feed data.pages`/`Feed data.pageParams` as defined by its representation and normalization section. Acceptance: no cache writes during render, absent data stays absent, unchanged first-page references survive, and rapid return cannot reuse earlier readiness. Depends on T015–T017.
- [ ] T019 [US2] Wire the preparation gate into `src/features/explore/explore-feed.tsx` before mounting `src/features/explore/explore-feed-results.tsx`; reserve responsive loading-region space and preserve existing continuation/error/focus behavior. Acceptance: old observer detaches, controls remain mounted, no keepPreviousData mixes criteria, and T015/T016 pass. Depends on T018.
- [ ] T020 [US2] Review and retain signal forwarding, post-await abort/revision checks, and coordinator idle resumption in `src/features/explore/use-explore-feed.ts`; review field-only rollback in `src/features/explore/feed-cache.ts` and `src/features/explore/action-transaction.ts`. Make only fixes demonstrated necessary by T016/T017. Acceptance: ignored cancellation and mutation/read races pass without blanket invalidation, whole-feed rollback, or new server/price state ownership. Depends on T019.
- [ ] T021 [US2] Verify T015–T017 and existing interaction/stability suites, inspect diffs/source constraints, and pass typecheck/lint/full tests; record actual reference/render and race results in `specs/003-search-and-url-sync/quickstart.md`. Acceptance: no liveness regression or unrelated-render increase; reverify after evidence edits before committing. Suggested logical commit: `fix(search): isolate criteria transitions and reset cached pagination`.

**Checkpoint**: Explore criteria are trustworthy independently of how criteria were supplied. US2 implementation can use public criteria in isolation after foundation; integrating into the running app follows US1.

## Phase 5: User Story 3 — Share, Restore, and Reset Filters (Priority: P1)

**Goal**: Direct links, browser history and one-click empty recovery keep controls, URL, and results synchronized.
**Independent Test**: Mount/reload with filtered parameters, restore existing history entries while a draft is pending, then clear a no-matches result in one activation.

### Tests first

- [ ] T022 [P] [US3] Extend `tests/integration/search-and-url-sync.test.tsx` and `tests/integration/app.test.tsx` for filtered first request without an unfiltered predecessor, reload/remount, empty-versus-error states, one-click Clear filters, focus restoration, parameter cleanup, first duplicates, invalid categories, Unicode/reserved values, and unrelated params/hash. Acceptance: a normalized equivalent URL triggers no extra criteria transition and reset returns unfiltered page0.
- [ ] T023 [P] [US3] Extend `tests/integration/search-races.test.tsx` with delayed own acknowledgements, edits after own search/clear requests, category-before-debounce acknowledgement, Back/Forward before timer expiry, equal-criteria history entries, normalization loops, and Strict Mode/final cleanup of popstate/timers. Acceptance: older drafts/write intent never overwrite restored URL state; every internal write uses replace with scroll:false.

### Implementation

- [ ] T024 [US3] Complete external/history reconciliation, immediate clear-all, idempotent URL normalization, own-acknowledgement revision handling and popstate cleanup in `src/features/search/use-search-criteria.ts` and `src/features/search/use-search-draft.ts`. Follow [data-model.md](data-model.md#transitions), including the navigation metadata cited by T012. Acceptance: T022/T023 pass without duplicating canonical criteria in local/Zustand state; history/reset/unmount invalidate work synchronously. Depends on T022–T023 and US1 hook implementation.
- [ ] T025 [P] [US3] Implement `src/features/search/search-empty-state.tsx` and export it through `src/features/search/index.ts`, following `specs/003-search-and-url-sync/contracts/search-and-feed.md`. Acceptance: readable status and keyboard-operable Clear filters use stable IDs/cursors; the component owns no criteria or Query data. Depends on T022–T023; can proceed alongside T024.
- [ ] T026 [US3] Pass the filtered empty slot and clear handler from `src/app/explore-client.tsx` to public ExploreFeed and restore input focus when the reset button disappears. Acceptance: filtered emptiness offers one-click recovery, unfiltered emptiness retains the general message, initial/continuation failures retain Retry, controls survive loading, and T022 passes with US2 preparation active. Depends on T024–T025 and US2.
- [ ] T027 [US3] Verify direct URL/history/reset independently with T022/T023, then rerun existing suites and pre-commit typecheck/lint/tests after reviewing source/new/staged diffs; record actual results in `specs/003-search-and-url-sync/quickstart.md` and reverify after evidence edits. Suggested logical commit: `feat(search): restore URL history and clear empty filters`. Acceptance: all three story checkpoints pass without weakening earlier assertions.

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: Finish documentation and validate the final feature, after all stories pass.

- [ ] T028 [P] Update `README.md` and `PROJECT_MAP.md` for implemented Search paths, ownership, 300 ms debounce, replace/history semantics, first-page revisits, reproducible mock controls, actual test coverage, memoization decisions, limitations, and truthful AI/human review notes. Acceptance: distinguish implemented search from deferred application live prices; no planned path is presented as implemented unless it exists.
- [ ] T029 [P] Run browser scenarios from `specs/003-search-and-url-sync/quickstart.md` at 320px/1280px, including scrolled criteria changes, focus/labels/touch targets, direct production URL/reload, existing Back/Forward entries, and rapid search/category/clear sequences. Record actual results or explicit unperformed checks in that file. Acceptance: no horizontal overflow/forced scroll or collapsing results region; actual Next history behavior agrees with the navigation tests. Depends on all stories and a successful production build; optional Playwright must be identified honestly.
- [ ] T030 Review `git diff`, new files and staged diff; check all introduced/changed source files for the 199-line cap/prohibited constructs and public import boundaries, then pass typecheck/lint/full tests/production build after the final edits. Update `specs/003-search-and-url-sync/quickstart.md` with actual outcomes and rerun required commit gates if that edit occurs afterward. Acceptance: all feature requirements have passing evidence or a disclosed unresolved limitation; stage only intended files, keep Husky enabled, and mark tasks complete only after verification. Suggested final logical commit: `docs(search): record feature validation and navigation behavior`.

## Dependencies & Execution Order

```text
T001 → T002 → Foundation (T003 → T004, plus T005 and T006)
Foundation → US1 (T007–T014)
Foundation → US2 isolated criteria tests; US1 → integrated US2 checkpoint (T015–T021)
US1 → US3 navigation work; US2 + US3 work → integrated US3 checkpoint (T022–T027)
All three stories → T028 + T029 → T030
```

- US1: T007→T011; T008→T010→T012; T009 and those implementations→T013→T014. T005 is required for navigation integration tests.
- US2: T015/T016/T017→T018→T019→T020→T021. Tests can pass explicit criteria without Search; preserve the chosen preparation architecture before app integration.
- US3: T022/T023→T024 and T025→T026→T027. T024 extends US1 hooks; do not edit those files concurrently with US1 work.
- Build before T029 browser production checks, then build again at T030 only if subsequent changes or unresolved concerns warrant it; do not claim a new build when reusing an unchanged successful candidate.
- Test-writing tasks may temporarily fail before implementation; atomic commits must include behavior and passing tests. Suggested commit boundaries are logical groups, not permission to bypass required gates. No push or merge is requested by this task list.

## Parallel Examples

| Story / phase | Separate-file opportunities after prerequisites |
| --- | --- |
| Foundation | T003 parser tests, T005 navigation driver, T006 feed extraction; T004 waits for T003. |
| US1 | T007 controls tests, T008 draft tests, T009 integration tests; later T010 draft helper and T011 controls. |
| US2 | T015 feed revisit tests, T016 response races, T017 mutation regressions; implementation then proceeds sequentially. |
| US3 | T022 URL/reset tests and T023 navigation races; later T024 hooks and T025 empty component. |
| Final | T028 README/map and T029 quickstart browser evidence touch separate files; T030 follows both. |

Examples describe potential independent work; follow current session delegation rules. Parallelizing test authorship does not remove its dependency on shared helper contracts.

## Requirement Coverage

| Spec requirements | Resolving tasks |
| --- | --- |
| FR-001, SC-006 | T007/T011/T013, T025/T026, T029/T030 |
| FR-002, SC-001 | T003/T004, T009/T012/T013 |
| FR-003, SC-002 | T008/T010/T012, T009, T023/T024 |
| FR-004, SC-004 | T003–T005, T012/T013, T022–T024, T029 |
| FR-005 | T008/T010/T012, T023/T024 |
| FR-006, SC-003 | T015/T018/T019, T016/T020 |
| FR-007 | T016/T017/T020/T021 |
| FR-008, SC-005 | T006, T015, T022/T025/T026 |
| FR-009, SC-006 | T007/T013/T019, T026/T029 |
| FR-010 | All test tasks and T014/T021/T027/T030 verification checkpoints |

Constrained-field implementation citations: T004 covers criteria and URL fields; T010 covers draft/timer generation/deadline; T012 covers navigation intent metadata; T018 covers per-entry readiness and Query pages/pageParams. All cite canonical data-model definitions rather than inventing additional constraints.

## Implementation Strategy

Deliver US1 as the first demonstrable slice after foundation, with typed controls, repository-backed results, and basic URL replacement. Add US2 reliability before treating filtered pagination as complete. Finish US3 navigation/reset, then final browser/documentation checks. Existing code already protects several cancellation/mutation cases: preserve and prove those mechanisms rather than rewriting them preemptively.

All 30 task boxes remain unchecked until implementation verification. Current baseline checks are not search feature evidence. The absence of `.specify/extensions.yml` means no before_tasks or after_tasks hooks are registered. Next phase is `$speckit-implement`; it is not executed by task generation.
