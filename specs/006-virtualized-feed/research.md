# Research: Virtualized Explore Feed

**Date**: 2026-12-07. Research is design evidence, not implementation performance evidence.

## 1. Window virtualization and fixed parity

**Decision**: Add `@tanstack/react-virtual@3.14.32` in implementation; use two single-lane window virtualizers for desktop parity, one active sequence on mobile. Start with overscan 3 per column and gap 20px. Render the union as globally ordered keyed siblings, positioned independently by column.

**Rationale**: Browser-window scrolling matches existing sentinel behavior. Current built-in multiple lanes choose shortest lanes, rather than index parity; cached assignment is not a parity contract. Independent measured sequences preserve append membership. Stable content IDs prevent position reuse from transferring component state. Registry read `npm view @tanstack/react-virtual version` returned 3.14.32; no dependency was installed in planning.

**Alternatives considered**: Built-in `lanes: 2` violates parity; virtualizing paired rows introduces artificial gaps under shorter cards; CSS columns reshuffle append membership; custom virtualization duplicates range/measurement machinery; duplicate mobile/desktop trees break identity and subscription bounds.

**Sources**: [Virtualizer API](https://tanstack.com/virtual/latest/docs/api/virtualizer), [React window example](https://tanstack.com/virtual/latest/docs/framework/react/examples/window), existing `src/features/explore/feed-list.tsx` and its parity/append tests.

## 2. Measurement, offsets and scroll correction

**Decision**: Use stable key callbacks, column-local `data-index` and `measureElement`; use document list origin as scrollMargin and subtract it for wrapper translation. Parent height is the larger column total. A single owner handles anchor correction; disable each instance's `shouldAdjustScrollPositionOnItemSizeChange` and browser anchoring in the virtual list.

**Rationale**: Window offsets include the toolbar/banner region. Two independent automatic scroll adjustments can compete. A shared ID/viewport-offset anchor provides one verifiable correction per geometry revision. Measurement caches are width dependent and must reset across breakpoint/width changes, while appends retain existing ID measurements.

**Alternatives considered**: Fixed heights cause overlap; treating document offsets as local translations double-counts the header; mixing manual resizeItem with measureElement for an index creates conflicting measurement ownership; independent correction policies can shift twice. Smooth programmatic scrolling during dynamic measurement is excluded.

**Sources**: [Virtualizer API](https://tanstack.com/virtual/latest/docs/api/virtualizer), [dynamic example](https://tanstack.com/virtual/latest/docs/framework/react/examples/dynamic), [core source](https://raw.githubusercontent.com/TanStack/virtual/main/packages/virtual-core/src/index.ts). Main/latest may advance; verify the locked version's property and adapter signatures before implementation. This two-column coordination policy is application design requiring the 2px browser check, not a library guarantee.

## 3. SSR, React 19 and fallback

**Decision**: Identical sequential server/first-client markup; post-mount activation requires actual positive element measurements. Retain fallback when APIs/geometry are unavailable. Prefer `useFlushSync: false` where supported and ordinary React DOM ownership.

**Rationale**: Client Components also prerender on the server. Enabled/initialRect options do not supply a readable fallback automatically. jsdom may expose viewport sizes while every element remains zero-height. Real measured tests and Chrome checks must prove optimization independently of fallback compatibility.

**Alternatives considered**: Disabling SSR loses the requested readable initial experience; checking only window availability/innerHeight enables an empty jsdom range; new hydration suppression hides defects; directDomUpdates adds unnecessary DOM ownership complexity.

**Sources**: [React adapter](https://tanstack.com/virtual/latest/docs/framework/react/react-virtual), [Virtualizer API](https://tanstack.com/virtual/latest/docs/api/virtualizer). Installed Next guidance read: `node_modules/next/dist/docs/app/getting-started/server-and-client-components.md` and `app/guides/server-and-client-boundary.md`.

## 4. Keyboard continuity

**Decision**: Retain one focus pin in range extraction and implement boundary Tab/Shift+Tab handoff by stable global content order. Merge mounted wrappers in that order, independent of visual parity. Expose list item positions and loaded set size.

**Rationale**: Keeping the current focused item alone does not make an unmounted successor keyboard reachable. Explicit mount/reveal/focus is required only at a card boundary where the target is otherwise missing. Preserve existing feed/end/reset handoffs and allow exit at real boundaries.

**Alternatives considered**: Pin every interacted item grows DOM with history; rely only on overscan fails long keyboard traversal; column-major DOM traversal hides logical successors and complicates return navigation.

**Sources**: [rangeExtractor API](https://tanstack.com/virtual/latest/docs/api/virtualizer), existing `use-feed-focus.ts`, Search spec's preventScroll reset and no-forced-scroll guarantees.

## 5. Mutation feedback survives virtual unmount

**Decision**: Keep existing locks/transactions; move only action failure flags to a coordinator-owned vanilla Zustand store selected per content/action. Settle flags from transaction lifetime, not mounted observer callbacks.

**Rationale**: `use-content-action.ts` uses local error state and suppresses setError after unmount; that would silently lose rollback/retry feedback. `action-transaction.ts` already owns authoritative Query patches and release, and `interaction-coordinator.ts` already owns per-action pending locks. A tiny session feedback store preserves state without duplicating server counts or pending state. Clear one error when a new permitted action begins; clear all only when session owner disposes.

**Alternatives considered**: Keeping all pending/failed cards mounted violates bounded DOM; copying server data into a UI store violates ownership; reading only component mutation observers is tied to mount lifetime; a global error store leaks sessions.

**Sources**: Repository files above, constitution principles III/IV, existing price-provider/store session pattern and interaction rollback/concurrency tests.

## 6. Isolation, tests and scope

**Decision**: Preserve FeedItem memo, immutable FeedRow/product props and ProductPrice selectors. Test real measured virtualizer behavior with a controlled geometry harness and actual Chrome layout. Adapt loaded-total browser assertions to traverse IDs while retaining every journey.

**Rationale**: `e2e/helpers.ts` currently expects 20 simultaneous articles; virtualized pagination intentionally removes distant cards. Existing zero-layout suites should continue proving fallback behavior, but cannot prove mounted-count savings. Geometry props must stay on wrappers to preserve the established identity boundary.

**Alternatives considered**: Disabling virtualizer in all tests produces no optimization proof; changing only snapshot counts weakens pagination coverage; blanket memoization obscures rather than proves isolation.

**Sources**: `tests/helpers/price-render-probes.tsx`, `tests/integration/price-render-isolation.test.tsx`, `tests/unit/explore/feed-list.test.tsx`, `e2e/helpers.ts`, README's recorded 203/16 baseline.

All design questions are resolved. Plan research included one read-only research agent explicitly requested by the planning skill; the primary agent checked official API/adapter/window documentation and repository integration points.
