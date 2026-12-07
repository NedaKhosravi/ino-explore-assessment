# Implementation Plan: 05 — Virtualized Explore Feed

**Branch**: `feat/virtualized-feed` | **Date**: 2026-12-07 | **Spec**: [spec.md](spec.md)

**Input**: `specs/006-virtualized-feed/spec.md`

## Summary

Introduce dynamically measured window virtualization without changing repository contracts or server/URL/live-price ownership. Two single-lane virtualizers preserve desktop parity; mobile uses one sequence. Merge their rendered items into a single content-ID-keyed, logically ordered DOM list. Coordinate one reading anchor and focus handoff across both columns. Lift action error feedback into session-owned transient UI state so virtual unmounts cannot discard failures.

## Technical Context

**Language/Version**: Strict TypeScript 5.9.3, React 19.3.1, Next.js App Router 16.5.0; Node ^20.19.0 or >=22.12.0, existing npm lockfile.

**Primary Dependencies**: Add `@tanstack/react-virtual@3.14.32` during implementation and commit lockfile; version resolved by `npm view` during planning. Retain Query 5.108.6, Zustand 5.1.0, Tailwind 4.3.5. Verify installed virtualizer signatures before writing integration; no framework upgrades.

**Storage**: Query pages/entities/optimistic fields; URL committed criteria; session price/theme stores unchanged. New session-scoped vanilla Zustand action-feedback store retains only per-action failure flags. Geometry/focus/ranges remain local transient presentation state; no persisted feed or measurements.

**Testing**: Vitest 4.1.12, RTL/jsdom controlled geometry and ResizeObserver; Playwright desktop/mobile with Chrome. Pre-specification-commit baseline verified this turn: typecheck/lint pass and 203 tests in 38 files pass. Existing recorded browser baseline is 16 journeys; browser/build checks have not been rerun during planning.

**Target Platform**: Browser window scrolling, keyboard/touch/pointer, SSR/hydration; 768px breakpoint, 390×844 and 1280×800 quantitative fixtures; retain 320px usability.

**Project Type**: Existing layered frontend, no API or service-worker schema changes.

**Performance Goals**: At most 24 mounted fixture cards plus one settled focus exception at both reference viewports for 36/360 loaded items; at most 2px settled anchor displacement for append/offscreen remeasurement. Preserve zero unrelated render deltas and unchanged cache/price-entry references.

**Constraints**: Every source file below 200 physical lines, zero explicit `any`/`eslint-disable`, stable test IDs, existing semantic tokens/ARIA/cursors, complete Strict Mode cleanup; no silent feature degradation.

**Scale/Scope**: Default 36 posts/30 products/8 creators; larger fixtures remain test-only. Windowing bounds DOM work, not Query memory or all geometry metadata.

## Constitution Check

*Pre-research: PASS. Post-design: PASS. No waived principles or unresolved clarification.*

| Principle | Design gate |
| --- | --- |
| I. Layering/contracts | Explore owns windowing; public data contracts unchanged; app passes canonical criteria identity; no UI seed/transport imports or upward dependencies. |
| II. Small/typed/accessible | Focused modules below, typed geometry, entity keys/test IDs, semantic list/articles, native actions and explicit disabled cursors. No duplicate responsive trees. |
| III. State ownership | Query/URL remain authoritative; action failure feedback is genuinely shared transient UI in a session-scoped Zustand store; geometry is local. |
| IV. Isolation/lifecycle | Existing FeedItem memo and price selectors remain; stable row props; one anchor correction owner, one shared stream; key-scoped feedback and complete resource cleanup. |
| V. Evidence/delivery | Measured-path tests distinct from safe fallback; actual Chrome layout, render/reference probes, full regression/build gates and honest documentation. |

## Project Structure

### Documentation (this feature)

```text
specs/006-virtualized-feed/
  spec.md
  checklists/requirements.md
  plan.md
  research.md
  data-model.md
  contracts/windowed-feed.md
  quickstart.md
  tasks.md                       # Verified implementation tasks
```

### Source Code (repository root)

Paths below are implemented; verification is recorded in quickstart.md. Additional layout/pagination suites and the browser traversal helper are mapped in PROJECT_MAP.md.

```text
src/features/explore/
  feed-list.tsx                  # Modify: composition, sorted keyed wrappers, fallback
  feed-window-types.ts           # New: geometry/range/focus contracts
  feed-window-layout.ts          # New: parity/index mapping, range merge, extent helpers
  use-feed-window.ts             # New: two unconditional virtualizer hooks, measured ranges
  use-feed-geometry.ts           # New: capability/origin/width lifecycle and layout revision
  use-feed-anchor.ts             # New: shared anchor and batched correction ownership
  use-feed-window-focus.ts       # New: pinned ID and cross-window keyboard handoff
  action-feedback-store.ts       # New: session/key-scoped failure state
  interaction-coordinator.ts     # Modify: own feedback-store handle and disposal
  action-transaction.ts          # Modify: settle feedback outside component lifetime
  use-content-action.ts          # Modify: select failure by content/action, retain lock guard
  explore-feed-results.tsx       # Modify: pass exact criteria identity to window scope
 tests/helpers/feed-geometry.ts  # New: controlled rects, observers, scroll and cleanup
 tests/helpers/large-feed.ts     # New: deterministic resolvable test-only 36/360 fixtures
 tests/unit/explore/feed-window-layout.test.ts
 tests/unit/explore/action-feedback-store.test.ts
 tests/integration/virtualized-feed.test.tsx
 tests/integration/virtualized-feed-focus.test.tsx
 tests/integration/virtualized-feed-interactions.test.tsx
 tests/integration/virtualized-feed-isolation.test.tsx
 tests/integration/virtualized-feed-hydration.test.tsx
 e2e/virtualized-feed.spec.ts
 docs/performance/feed-virtualization.md
```

Extend existing feed-list, feed pagination/focus, interaction, render-isolation, search/navigation and offline suites. Adapt `e2e/helpers.ts`, `e2e/explore.spec.ts` and `e2e/offline.spec.ts` to assert loaded discoveries through traversal rather than simultaneous DOM counts. Retain every original journey. Split fixtures/suites before the line cap, without compressing formatting.

**Structure Decision**: Keep the virtualizer behind FeedList within Explore. Keep wrapper geometry props outside FeedItem so changing position does not change content/product props. Existing `src/data/`, theme, worker, and price stream implementation need no feature changes.

## Phase 0 — Research decisions

[research.md](research.md) records official sources, repository evidence and rejected alternatives. The setup helper reports `BRANCH: 006-virtualized-feed` from feature selection; actual Git branch is `feat/virtualized-feed`. Ignored local `.specify/feature.json` selects the directory and is not committed.

## Phase 1 — Design and integration

### Geometry, DOM and fallback

Call two window hooks unconditionally to obey hook rules: desktop partition by first-seen global index parity, mobile all rows in the first hook and second count zero/disabled. Both use `lanes: 1`, stable content-ID `getItemKey`, `gap: 20`, initial overscan 3, and a conservative size estimate derived from existing card structure/product count. Dynamic measurement is authoritative. Never use shortest-lane placement.

Compute list origin as `getBoundingClientRect().top + scrollY`. Refresh on preceding layout changes (including offline banner), container width and viewport changes with scoped observers; remove every observer/listener/frame on cleanup. `scrollMargin` uses this origin; position each measured wrapper at `virtualItem.start - scrollMargin`. Wrapper `data-index` is column-local; ref measurement routes to the owning virtualizer. Parent extent is max column total size, excluding document origin. Do not mix `resizeItem` and `measureElement` for the same item.

Merge both ranges into global-index order beneath one semantic list, with `aria-posinset` and loaded `aria-setsize`. Each desktop column uses columnWidth = (listWidth - 20) / 2 pixels; column zero is positioned at left = 0 and column one at left = columnWidth + 20. Mobile uses full listWidth and left = 0. Stable content-ID keys preserve mounted FeedItem instances across append and window changes. Geometry never enters FeedItem props. Existing child-column implementation assertions become visual parity/identity assertions.

Server and initial client render the same responsive non-virtualized fallback: two independent desktop parity columns (index % 2 === 0 / index % 2 === 1), and one sequential mobile stack. CSS selects the visible column arrangement without duplicate card trees; matching hydration markup is mandatory. Activate positioning/windowing only after mount with positive list width, positive measured item heights, viewport geometry, and working measurement support; checking innerHeight alone is insufficient in jsdom. Without support retain readable fallback. Never suppress new hydration warnings. Use React adapter `useFlushSync: false` if supported by the locked version; do not enable direct DOM mutation mode.

### One correction owner

Disable automatic size-change scroll adjustment in both virtualizer instances and browser scroll anchoring on the positioned list. Maintain one visible content-ID anchor and last committed viewport top. Before geometry invalidation preserve that snapshot; after both measurements and layout commit, compute its new top and apply one non-animated window scroll correction for that geometry revision. Refresh the snapshot after correction; ignore self-generated scroll notifications as a new user anchor. React batches ResizeObserver notifications; one shared layout effect corrects after each committed geometry revision. No additional application frame/timer is scheduled, and refreshing the baseline prevents duplicate corrections.

Do not correct on explicit user scroll, criteria changes or viewport/breakpoint changes. Criteria-key remounts and width/user-scroll snapshots invalidate incompatible corrections; active-effect guards reject disposed observation callbacks. Width changes invalidate width-dependent height caches. Append keeps ID measurements and column membership. Validate this policy in Chrome against the 2px target; do not assume two default virtualizer policies compose correctly.

### Focus and criteria

Keep pinned focus as one content ID and include its local index through each virtualizer's `rangeExtractor` union with the ordinary range. Capture focus within the list. Native Tab works inside a card; at its first/last enabled tabbable control, resolve the predecessor/successor in global discovery order. If absent from the mounted range, prevent that boundary Tab, replace the pin with the target ID, reveal it without smooth scrolling, and focus its first/last enabled control after layout. The transfer must complete before paint and never strand focus on the document. At true feed boundaries permit navigation to surrounding controls; retain existing Retry/end/reset handoffs. Test reverse traversal and native video controls; do not intercept ordinary keystrokes or create a keyboard trap.

Pass a normalized exact criteria key from ExploreFeedResults, not from search internals. Criteria identity changes remount/reset geometry and cancel focus/anchor work without remounting controls or shared providers. Do not call scrollTo(0). For deep scroll outside a newly shortened list, render a clamped nearest valid range so stale virtual indexes cannot hide loaded results; browser document-height clamping is allowed. Existing URL debounce/history/cancellation/cache preparation remain authoritative.

### Mutation and stream survival

The existing coordinator already retains pending locks across card unmount; `executeAction` already settles Query patches independently. Its local error flag currently disappears. Add a vanilla Zustand feedback store owned by the same coordinator session, keyed by content/action and selecting stable booleans. Clear only that key on a successful acquisition; set failure in transaction catch after rollback; clear on success; notify only affected subscribers. No DOM feedback is written after session disposal. Clear the store with owner disposal, not card cleanup. Do not duplicate counts, entities, or pending locks in the store.

Keep promise completion and release outside per-observer callbacks so offscreen settlement cannot be lost. UI retry remains explicit and offline guarded. Returning cards read shared error/lock state and Query fields. Existing ProductPrice per-product selector restores current hidden-product values automatically; no price-store, cache, provider, or recovery changes are needed.

### Verification and evidence

Follow [quickstart.md](quickstart.md) and [UI contract](contracts/windowed-feed.md). Add real geometry tests without mocking away the virtualizer itself, plus ordinary zero-layout fallback tests. Use render probes around real boundaries at a settled, stationary viewport. Distinguish expected scrolling mounts/renders from prohibited price/action render deltas. Memoization remains limited to existing FeedItem identity and stable virtualizer subscription/key callbacks; any additional memo requires measured evidence.

Acceptance maps: FR-001–003/SC-001–002 geometry and Chrome traversal; FR-004/008/SC-003 pagination/criteria; FR-005/009/SC-005 focus/hydration; FR-006–007/SC-004 action/price remount and probes; FR-010/SC-005 theme/offline regressions; FR-011–012/SC-006 full gates and delivery records. Update README and PROJECT_MAP only with verified implementation/evidence. Implementation and task outcomes are tracked separately in tasks.md and quickstart.md.

## Complexity Tracking

No constitutional exceptions. Two virtualizers and one anchor owner are necessary to retain fixed parity with variable heights; shared failure feedback is necessary because the renderer intentionally unmounts cards. The 24-card target is fixture-specific, and fallback is deliberately unwindowed.
