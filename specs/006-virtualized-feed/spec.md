# Feature Specification: 05 — Virtualized Explore Feed (Windowed Rendering for Long Feeds)

**Feature Branch**: `feat/virtualized-feed`

**Created**: 2026-12-07

**Status**: Implemented and verified — 2026-12-08

**Input**: Bound mounted Explore cards during long window-scrolling sessions while preserving variable-height masonry, pagination, accessibility, isolated updates, search, Dark Mode, and Offline/PWA behavior.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Browse a long feed smoothly (Priority: P1)

As a visitor, I can scroll through many discoveries without the page retaining every card or disrupting my reading position.

**Why this priority**: Rendering work must remain bounded as discoveries accumulate.

**Independent Test**: Browse 36-item and 360-item feeds with varied captions/products at mobile and desktop sizes; count mounted cards and track positions while scrolling both ways.

**Acceptance Scenarios**:

1. **Given** a long loaded feed, **When** I scroll the browser window, **Then** visible cards and a nearby buffer are mounted, distant cards are removed, and newly revealed cards appear without blank visible gaps or overlaps.
2. **Given** differing card heights or delayed media, **When** dimensions settle, **Then** cards remain separated and the reading anchor is preserved without oscillating scroll corrections.
3. **Given** widths below 768px or at least 768px, **When** I browse, **Then** I see respectively one sequential column or two independent columns with first-seen even/odd membership and 20px spacing; appends do not move existing cards between columns.

### User Story 2 - Continue and recover without losing context (Priority: P1)

As a visitor, I can load additional discoveries automatically or by keyboard, recover from errors, and recognize completion.

**Why this priority**: Windowing must preserve reliable access to every result.

**Independent Test**: Exercise automatic/manual continuation, overlapping triggers, continuation failure/retry, terminal pages, criteria changes at a deep scroll position, and browser history.

**Acceptance Scenarios**:

1. **Given** 20 initial discoveries, **When** I approach the actual loaded-feed end or activate Load more, **Then** one continuation request appends results without duplicate IDs, skipped results, column reassignment, or a programmatic scroll jump.
2. **Given** a failed continuation, **When** I activate Retry, **Then** loaded discoveries remain usable, the failed continuation recovers, and successful focused Retry hands focus to the feed; focused Load more at completion hands focus to the end status.
3. **Given** deep scrolling, **When** committed search/category changes or Back/Forward restores criteria, **Then** only the correct fresh result set appears, obsolete positions cannot cause an empty window, and existing debounce, input focus, and no-forced-scroll behavior survive.

### User Story 3 - Keep interactions and recovery trustworthy (Priority: P1)

As a visitor, I can use Like/Save, live prices, themes, and offline browsing while cards enter and leave view without losing confirmed information or keyboard focus.

**Why this priority**: DOM savings must preserve the existing experience and correctness guarantees.

**Independent Test**: Scroll cards out and back during controlled mutations and price events; repeat with keyboard focus, both themes, connectivity changes, hydration, and unavailable layout measurements.

**Acceptance Scenarios**:

1. **Given** an in-flight Like/Save, **When** its card leaves and returns, **Then** pending guards, authoritative success or action-specific rollback, counts, and retry feedback remain correct; independent actions survive and unrelated mounted items do not re-render.
2. **Given** a shared live-price session, **When** cards leave/return or an offscreen product receives updates, **Then** returning cards show the latest accepted price, all visible matching instances update, and unrelated displays/cards/list remain untouched by the price event.
3. **Given** keyboard focus inside a card, **When** it would leave the ordinary window, **Then** focus stays on its usable control; keyboard traversal can reach subsequent discoveries without silently dropping focus to the document.
4. **Given** either theme or connectivity loss/recovery, **When** scrolling mounts cards, **Then** token styling, offline action guards, retained data/prices, status announcements, and bounded stream recovery remain unchanged.
5. **Given** server output, initial hydration, or unavailable layout APIs, **When** the feed renders, **Then** available discoveries remain readable through a safe fallback, without hydration mismatch, duplicate responsive trees, or empty renders caused by missing measurements.

### Edge Cases

- Empty, one-item, short, duplicate-only, and terminal pages preserve current states; repeated observer/manual triggers cannot drain pages because virtual height is incorrect.
- Crossing 768px, orientation changes, long captions, variable product counts, failed media, and delayed image/video sizing recalculate geometry without overlap or horizontal overflow. Breakpoint changes may rearrange columns; appends may not.
- A focused offscreen card may remain mounted as one bounded exception. Criteria replacement follows existing focus behavior and must not retain an obsolete card as a current result.
- Recycled positions must never inherit another content ID's action, media, price, or focus state. Returning content restores shared/cached state; local media playback or expired price animation need not resume.
- Unmount during measurement, observation, scrolling, or pending mutations leaves no virtualizer-owned listeners, observers, scheduled work, or stale callbacks. Existing mutation/session ownership remains intact under Strict Mode.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Use browser-window scrolling to mount visible items plus finite overscan. Mounted count MUST depend on viewport/geometry and buffer, not total loaded pages. Preserve apparent total scroll extent and render every result when reached.
- **FR-002**: Dynamically account for actual card heights and subsequent size changes. Prevent overlap, blank visible regions after layout settles, and repeated corrective scrolling. Append and offscreen remeasurement MUST preserve the visible reading anchor when viewport and criteria are unchanged.
- **FR-003**: Preserve single-column order below 768px and independent two-column parity masonry at/above 768px with 20px gaps. Appends MUST preserve column membership and existing mounted-card identity; never render duplicate mobile/desktop card trees.
- **FR-004**: Keep initial requests at 20, stable-ID deduplication, cursor isolation, one in-flight request per continuation, automatic end proximity detection, accessible Load more/Retry, skeletons, empty/error states, retained content on page failure, and reliable completion. Continuation controls/status MUST remain reachable at the true loaded-content end.
- **FR-005**: Preserve all existing stable `data-testid` values, semantic feed/list/article landmarks, product fields and media alternatives, accessible names/toggle states, visible focus, disabled behavior/cursors, touch targets, and retry/end/reset focus handoffs. Retain the focused card and support keyboard progression to newly mounted discoveries.
- **FR-006**: Preserve immediate optimistic Like/Save, per-item/action repeated-toggle guards, immutable field-scoped reconciliation/rollback, actionable failure feedback, and unaffected item/page references. Windowing MUST NOT cancel/duplicate mutations or lose pending/error state; a single action causes zero unrelated mounted feed-item renders at a stationary viewport.
- **FR-007**: Price events MUST update only matching mounted price displays, including repeated product instances; they cause zero feed/list/item/product-card or unrelated-price renders and no feed-cache writes. Hidden-product updates MUST appear on remount. Scrolling MUST NOT restart the shared stream or alter timestamp ordering, retained prices, status isolation, recovery, or cleanup.
- **FR-008**: Preserve canonical URL search/category state, 300ms debounce, immediate category/clear/history changes, cancellation, stale-response protection, pagination reset, and input synchronization. Reset obsolete measurement/window bookkeeping when criteria change without forcing scroll or mixing result sets.
- **FR-009**: Initial server/client markup MUST hydrate consistently. When usable layout measurement is unavailable, render a readable non-windowed fallback; enable windowing only when geometry is usable. Fallback tests alone MUST NOT be accepted as evidence of DOM optimization.
- **FR-010**: Preserve Dark Mode precedence, persistence, pre-paint behavior, tokens, contrast, and isolated theme subscriptions. Preserve offline guards for mutations/retries/pagination, loaded discoveries and last prices, stream pause/recovery, production-only worker registration, caching exclusions, and static offline launch behavior. Do not introduce persistence or offline queued writes.
- **FR-011**: Automated verification MUST cover bounded mounted counts, scrolling both ways, variable/delayed heights, masonry append stability, resize, pagination/retry/end/focus, hydration/fallback, criteria races, mutation unmount/remount, price isolation/references, and listener/timer cleanup. Use controlled geometry/events/promises and deterministic timing; browser coverage MUST exercise actual window scrolling/layout.
- **FR-012**: Delivery MUST pass the entire existing unit/integration suite (recorded baseline 203 tests), existing Chrome E2E journeys (recorded baseline 16), and added cases, plus typecheck, lint, production build, and hygiene checks. Update pagination assertions that assumed all loaded cards stay mounted while retaining their journey coverage. Record actual outcomes and render/reference evidence. Update README Performance/Known Limitations and PROJECT_MAP to describe implemented behavior only after verification.

### Key Entities *(include if feature involves data)*

- **Loaded discovery**: Existing content ID, creator, media, action fields, and linked products; loading/cache ownership remains unchanged.
- **Rendering window**: Visible discovery IDs, finite nearby buffer, and optional focused-card exception within the loaded ordered feed.
- **Layout measurement**: Transient dimensions, column placement, and total extent for current criteria/viewport; not a new server or shareable state source.
- **Reading/focus anchor**: Stable content/control identity and viewport offset preserving browsing and keyboard continuity.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: With measured 400–1200px variable-height fixture cards at 390×844 and 1280×800 viewports, both 36-item and 360-item loaded feeds mount at most 24 cards at settled start/middle/end positions, plus at most one focused-card exception. All IDs are reachable without missing or duplicated discoveries across full traversal; removed cards remount correctly on reverse traversal.
- **SC-002**: At both viewports, controlled height changes/appends produce zero overlaps or blank visible gaps after measurement settles; appending preserves every existing column assignment. Without user scroll, viewport resize, or criteria change, append/offscreen remeasurement displaces the visible anchor by at most 2px after settling.
- **SC-003**: Every automatic/manual pagination, failure/retry, terminal focus handoff, deep-scroll criteria replacement, and history scenario completes without duplicate requests/results, inaccessible continuation controls, forced scroll resets, or obsolete cards presented as current matches.
- **SC-004**: At a stationary viewport, one price event produces zero unrelated display/card/item/list renders; one Like/Save action produces zero unrelated item renders. Unaffected cache/page/item and live-price entry references remain identical; hidden/remounted items show current prices and action results in every controlled case.
- **SC-005**: All keyboard, theme, offline/recovery, hydration, and no-layout fallback scenarios preserve existing behavior, with zero hydration/runtime errors and zero virtualizer-owned resources or callbacks remaining after disposal.
- **SC-006**: All required existing and added checks pass with recorded actual counts; documentation explains measured mounted-card bounds, isolation evidence, and fallback/focus exceptions without claiming unverified results.

## Assumptions

- [AGENTS.md](../../AGENTS.md) is the actual authority referred to as `AGENT.md`; [constitution v1.0.0](../../.specify/memory/constitution.md) governs. Preserve layering, strict typing, stable identities, and accessible controls. Every source file MUST stay below 200 physical lines, with zero explicit `any` types and zero `eslint-disable` comments.
- Depends on [Explore/UI including masonry and Dark Mode amendments](../002-explore-feed-and-ui/spec.md), [Search/URL](../003-search-and-url-sync/spec.md), [Real-Time Prices](../004-realtime-price-stream/spec.md), [Offline/PWA](../005-offline-and-pwa/spec.md), and [theme evidence](../../docs/performance/dark-mode.md). Product IDs retain the polish amendment's props/test-ID presentation; no earlier visible-ID requirement is reinstated.
- Requested planning constraints: prefer `@tanstack/react-virtual` with `useWindowVirtualizer` and `measureElement`, or an equivalent lightweight window virtualizer with dynamic measurement. Exact adapter, geometry model, overscan choice, and memoization justifications belong in the plan. No dependency or source implementation is added in this step.
- TanStack Query retains server/cache/optimistic state; URL retains committed criteria; Zustand retains independent price/theme/shared UI state. Measurements/window bookkeeping remain transient presentation state and do not duplicate entities or criteria. Shared stream lifetime stays outside cards.
- The 24-card target is a deterministic fixture bound, not a universal bound for arbitrarily tiny cards or unlimited viewport sizes. Server/non-layout fallback is exempt from windowing counts; a real browser and controlled measured tests must prove the optimized path.
- This is user-labelled feature “05”; sequential directory `006-virtualized-feed` avoids collision with existing `005-offline-and-pwa`. The branch remains `feat/virtualized-feed`.
- Scope excludes new domain schemas, sorting/filter behavior, persistent feeds, offline writes, production transports, and future commerce features. Spec/plan/tasks preparation and existing commit/build gates remain mandatory; this step records requirements, not implementation or completed regression evidence.
