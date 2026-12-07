# UI Contract: Windowed Explore Feed

## Public compatibility

Keep Explore's current repository/coordinator/criteria inputs and existing exports compatible. FeedList may receive an additional internal optional normalized `criteriaKey` from ExploreFeedResults, with a default for direct tests. Do not import Search internals. No endpoint, URL parameter, stream transport, or service-worker protocol changes.

`explore-feed`, `explore-list`, `explore-sentinel`, `content-{contentId}`, existing product-instance/price/action/error/retry IDs and status IDs retain their names and meanings. A content ID's absence from mounted DOM is not proof that it is absent from loaded results. Add no public debug controls or production test routes.

## Layout contract

- Browser window is the scroll container. Below 768px use global sequence; at/above it use first-seen global parity. Item ID and visual column membership survive append.
- One `role=list` / accessible Explore discoveries label contains logically ordered `role=listitem` wrappers and existing articles. Wrappers expose logical position and loaded set size. There is only one card tree per content ID.
- Content-ID React keys remain stable. Local indexes are used only for the owning virtualizer's `data-index`. Position styles are wrapper concerns; FeedItem receives existing immutable row/dependency props.
- One full-height relative list spacer uses max active column extent. Absolute items subtract document list origin from measured start; horizontal widths account for the 20px gutter. No duplicate gap in measured margins.
- Continuation sentinel and existing progress/error/Load more/Retry/end presentations stay after the full spacer, never inside a recycled range. Existing cursor/online guards remain the only load authority.
- Virtualizer measurement/subscription callbacks do not consume live price or theme state, and never write Query data. FeedItem's existing identity boundary remains justified.

## Internal module responsibilities

| Module | Inputs | Output/ownership |
| --- | --- | --- |
| `feed-window-layout.ts` | readonly rows, column count, measured ranges, optional focus ID | Pure stable-ID/global-local mapping, sorted unique render descriptors and max extent. |
| `use-feed-geometry.ts` | list ref, criteria identity | Validated browser geometry, generation and readiness; owns size/origin/breakpoint observation. |
| `use-feed-window.ts` | readonly rows, geometry, focus pin | Two unconditional hook instances, active ranges/extent and per-column measurement refs; no domain state writes. |
| `use-feed-anchor.ts` | list ref, current descriptors, geometry/user-scroll revisions | One anchor snapshot and one batched correction after committed layout; owns correction cancellation. |
| `use-feed-window-focus.ts` | rows, mounted descriptors, reveal callback | Focus ID/range extension, boundary keyboard handlers and pending layout focus transfer. |
| `action-feedback-store.ts` | session ownership and content/action keys | Stable `hasError(key)` primitive selection, key-scoped set/clear and guarded disposal. |

Use typed readonly descriptors with `contentId`, `globalIndex`, `localIndex`, `column`, `start` and `size`. Reject non-finite offsets/invalid indexes; never use explicit any at measurement boundaries. Memoize key/range/subscription callbacks only where their identity avoids rebuilding library caches/listeners.

## Keyboard/focus contract

Keep native controls and all existing ARIA/disabled/cursor semantics. Capture Tab only when progression across a card boundary would skip an unmounted logical neighbor. Resolve enabled first/last control after target mount; Shift+Tab traverses backward. Native traversal within a card is unchanged. At the actual first/last discovery, allow exit to surrounding page controls, including continuation controls.

A manually scrolled focused card is pinned even outside ordinary overscan. Focus transfer replaces that pin with the target and finishes after layout; at settled state at most one extra card is mounted. A target without enabled controls is skipped to the next valid logical target or the surrounding control boundary; no infinite traversal or focus trap. Preserve retry-to-feed, terminal-more-to-end, filter-reset-to-input and search focus behavior. Cancel obsolete transfers on criteria changes/unmount and never focus stale detached nodes.

## Fallback/criteria contract

Server and initial browser markup match. Missing/nonpositive layout measurements or absent measurement support selects a readable ordinary list, not an empty virtual range. Measured windowing activates post-mount. Do not introduce hydration suppression or disable SSR.

Criteria replacement invalidates only local geometry/focus work and reuses the established Query criteria preparation/cancellation path. Clamp out-of-range rendering indexes when the result set shrinks. No explicit top scroll or URL write originates in windowing. Width changes invalidate height caches without changing server/cache ownership.

## Feedback and lifecycle contract

Existing per-item/action locks serialize repeated toggles; Like/Save remain independent. Store only transient error flags in the coordinator-owned vanilla Zustand store. Transaction acquisition clears that key, failure records after field rollback, success clears, disposal blocks later writes. Card unmount unsubscribes its selectors but does not erase feedback or release another owner's lock. UI retry remains explicit and offline guarded.

Windowing/card lifetimes cannot recreate the price session. All currently mounted instances of a product select the accepted live entry; hidden updates are available on remount. A stationary price event yields zero list/item/card/unrelated-display renders and unchanged feed references. An action yields zero unrelated item renders. Theme/connectivity guarantees remain intact.

Release all geometry observers, scroll/resize/focus listeners and owned frames/timers on disposal and Strict Mode replay; generation guards ignore queued callbacks after cleanup. Never stop shared streams or in-flight mutations from a recycled wrapper's cleanup.
