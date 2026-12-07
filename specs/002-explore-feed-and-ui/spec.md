# Feature Specification: 02 — Design System Primitives, Explore Feed, ProductCard, and Optimistic Like/Save Interactions

**Feature Branch**: `feat/explore-feed-and-ui`

**Created**: 2026-12-06

**Status**: ready for implementation

**Input**: Deliver accessible shared primitives, a responsive Explore feed, complete linked-product cards, and immediate, recoverable Like/Save interactions using the completed data contracts.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Discover content and linked products (Priority: P1)

As a visitor, I can browse creator content and inspect linked products on mobile or desktop so I can discover items with clear prices and availability.

**Why this priority**: Readable content and trustworthy product information are the core discovery experience.

**Independent Test**: Open Explore with controlled feed results and inspect its first page and product cards without mutations or live prices.

**Acceptance Scenarios**:

1. **Given** the default dataset, **When** Explore opens, **Then** loading skeletons precede 20 distinct content items in repository order, showing creator identity, caption, publication information, supported media, and every linked product.
2. **Given** a product card, **When** inspected, **Then** ID, title, brand, image, formatted price, currency, category, and a readable stock badge are visible and visually distinct from creator/content metadata.
3. **Given** widths of 320px and 1280px, **When** browsing, **Then** a single mobile column and balanced desktop layout remain usable without horizontal page scrolling; offscreen images load lazily and media has appropriate alternatives.
4. **Given** shared primitives, **When** navigating by keyboard, **Then** controls have visible focus, meaningful labels, operable behavior, and accurate disabled/toggle states; stock meaning does not depend on color alone.

### User Story 2 - Continue browsing and recover (Priority: P1)

As a visitor, I can load more content automatically or explicitly and recover from loading errors without losing displayed content.

**Why this priority**: Reliable continuation and recovery keep discovery usable beyond the first page.

**Independent Test**: Supply paginated, overlapping, empty, delayed, and failing responses; exercise automatic loading, keyboard loading, and retry independently of Like/Save.

**Acceptance Scenarios**:

1. **Given** 20 loaded items, **When** the loading sentinel becomes visible or Load more is activated, **Then** one next-page request runs, loading is announced, and the default dataset reaches 36 unique items followed by an end-of-results message.
2. **Given** overlapping pages and simultaneous automatic/manual triggers, **When** loading completes, **Then** each content ID appears once in first-seen order and no duplicate in-flight request occurs for that page.
3. **Given** an initial failure or empty result, **When** displayed, **Then** the visitor sees respectively Retry or an explicit empty state; successful retry replaces the error with content.
4. **Given** loaded content and a failed subsequent page, **When** Retry is activated, **Then** existing content stays usable and only the failed continuation is retried.
5. **Given** automatic observation is unavailable, **When** more results exist, **Then** keyboard-operable Load more still completes pagination.

### User Story 3 - Like and save with trustworthy feedback (Priority: P1)

As a visitor, I can like or save content and see immediate feedback, with clear recovery when an action fails.

**Why this priority**: Immediate, accurate engagement makes discovery responsive without misleading the visitor.

**Independent Test**: Hold and settle controlled Like/Save promises independently, including failures and concurrent actions; inspect counts, feedback, and unaffected-item render evidence.

**Acceptance Scenarios**:

1. **Given** either action's initial flag/count, **When** activated, **Then** its pressed state and count change immediately by exactly one before completion; success reconciles to authoritative values and a later inverse action restores original values.
2. **Given** a pending action, **When** that same item/action is activated again, **Then** disabled behavior and a mutation guard prevent another request; the other action and other items remain usable.
3. **Given** a failed Like or Save, **When** it settles, **Then** only that action's previous flag/count are restored, accessible non-intrusive feedback identifies the failed action, and explicit retry is available.
4. **Given** simultaneous Like and Save or actions on different items, **When** one fails and another succeeds in either completion order, **Then** successful state survives, counts stay nonnegative, and unrelated items do not re-render.
5. **Given** cached appearances of an item and a conflicting pending read, **When** an action settles, **Then** all appearances agree on its action state and a stale read cannot erase the optimistic or confirmed change.

### Edge Cases

- Fewer than 20 available items display completely; an empty initial page shows the empty state, while an empty terminal continuation preserves loaded content and shows completion.
- Duplicate-only pages add no duplicate cards; continue using the returned cursor until completion and retain manual loading if automatic loading stops making visible progress.
- Long text and all stock statuses remain readable. Failed media shows an accessible fallback without hiding metadata/actions. Video uses accessible native controls without autoplay.
- Cancelled/obsolete reads do not surface as actionable failures. Changed committed criteria start fresh pagination; late responses cannot mix result sets even if a replacement repository ignores cancellation.
- A product linked to multiple items appears in each with distinct stable test identities. A zero-count inactive action becomes one; failure restores the exact prior count.
- Unmounting releases observers and prevents late component feedback. At most one active in-flight request per cursor is allowed at a time. Cancelled attempts, including Strict Mode replay, may restart cleanly; only one accepted response is committed, without duplicate items or observers.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Provide reusable Button, Input, Badge, Spinner, and Skeleton primitives with consistent semantic colors, typography hierarchy, spacing, and radii. Primitive tests MUST demonstrate labeled input, enabled/disabled/focused buttons, all stock badges, and accessible loading states.
- **FR-002**: Interactive controls MUST have semantic keyboard behavior, visible focus, meaningful accessible names, explicit `cursor-pointer`, and overriding `cursor-not-allowed` plus disabled behavior when disabled. Inputs MUST have associated labels; Like/Save MUST expose `aria-pressed`. Loading, errors, and completion MUST be announced without unexpected focus changes. After a focused Retry succeeds, focus moves to the feed container or first newly rendered item/status region with `tabIndex={-1}`. When a focused Load more reaches completion, focus moves to the end-of-feed message with `role="status"` and `tabIndex={-1}`.
- **FR-003**: Interactive controls, feed items, and product cards MUST have explicit stable `data-testid` values. Repeated identities MUST use entity IDs, with content/product pairs distinguishing repeated linked-product instances; indexes MUST NOT determine identity.
- **FR-004**: Request 20 initial items through the existing feed contract, display creator/content information and every linked product, preserve repository ordering, and use lazy-loaded images with appropriate media alternatives and failure fallbacks.
- **FR-005**: Support automatic infinite scroll and an accessible Load more fallback. Deduplicate by content ID, prevent duplicate in-flight page loads, show continuation progress, and stop requesting at `nextCursor: null` with a visible terminal state.
- **FR-006**: Distinguish initial skeletons, empty results, initial errors with Retry, and continuation errors with Retry that retain usable content. Duplicate triggers and retries MUST NOT skip pages.
- **FR-007**: ProductCard MUST visibly display ID, title, brand, image, category, stock status, currency code, and current formatted price. Interpret repository prices as integer minor units: `6800` USD displays as `$68.00` with USD explicit. Stock badges MUST distinguish In stock, Low stock, and Out of stock through readable text.
- **FR-008**: Keep product price presentation independently replaceable by a per-product live-price subscriber without changing card layout. Repository prices remain the fallback; this milestone MUST NOT introduce card/feed subscriptions to an entire price map or rewrite feed data for prices.
- **FR-009**: Like/Save MUST immediately patch only matching action fields across matching cached items, cancel conflicting reads, capture affected prior values, reconcile authoritative results on success, and restore only affected values on failure. Whole-feed rollback MUST NOT erase independent changes; untouched items/pages retain references.
- **FR-010**: Allow at most one pending mutation per content ID/action, disabling and guarding repeated activation until settlement. Like and Save remain independent. Failure feedback MUST be action-specific, accessible, non-intrusive, and support explicit retry without automatically repeating a toggle.
- **FR-011**: One item's interaction MUST cause zero unrelated feed-item renders. Record render-count/reference evidence and justify each memoization boundary in performance documentation.
- **FR-012**: Keep committed search/category result sets isolated, reset pagination when criteria change, and propagate abort signals. Late results MUST NOT replace newer criteria or overwrite interaction state. This provides a feed integration boundary without adding search controls or URL navigation behavior.
- **FR-013**: Automated unit/integration verification MUST cover ProductCard's complete fields, all stock badges and fallback price formatting; primitive labels, focus, test IDs, disabled behavior and toggle accessibility; initial/empty/error/terminal feed states; pagination overlap, repeated triggers, fallback loading and retry; and both actions' optimistic success, inverse toggle, rollback, repeated-toggle guards, concurrent completion orders, stale-read protection, and unchanged references/renders. Use controlled promises/events and fake timers where timing matters.

### Key Entities *(include if feature involves data)*

- **Content**: Existing ID, resolved creator, caption, image/video media, publication timestamp, independent Like/Save flags/counts, and nonempty linked product IDs.
- **Creator**: Existing ID, display name, and avatar identifying the author.
- **Product**: Existing ID, title, brand, image, integer-minor-unit USD price, category, and `in_stock`, `low_stock`, or `out_of_stock` availability.
- **Feed page**: Ordered content, linked products keyed by ID, and an opaque continuation cursor or terminal null.
- **Interaction result**: Content ID plus authoritative flag/count for one action; pending/error feedback belongs to the item/action rather than the whole feed.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A visitor can browse all 36 default items as 20 initial items plus 16 more, with zero duplicate or missing content IDs using automatic or manual continuation.
- **SC-002**: Every linked-product instance exposes all eight required fields, all three stock meanings are distinguishable without color, and every tested USD price has correct two-decimal formatting.
- **SC-003**: At 320px and 1280px widths, all feed content/actions remain usable without horizontal page scrolling; 100% of interactive controls are keyboard-operable with visible focus and accurate disabled state.
- **SC-004**: For both actions, visible state/count changes occur before the controlled response resolves; 100% of success, failure, repeated-activation, and concurrent-action scenarios end at expected counts without losing independent changes.
- **SC-005**: Every initial and continuation failure has a working retry path; continuation failures remove zero previously loaded items and recovery adds no duplicates.
- **SC-006**: Review evidence shows zero unrelated item renders for a single-item action and unchanged identities for unaffected items/pages; replaced criteria display zero items from late obsolete responses.

## Assumptions

- [AGENTS.md](../../AGENTS.md) is the repository's actual rule filename (the request's `AGENT.md` refers to it); [constitution v1.0.0](../../.specify/memory/constitution.md) governs this feature. Neither source's rules are waived.
- Depends on completed [feature 01](../001-data-layer-and-mock-api/spec.md), public [domain types](../../src/data/types.ts), and [ExploreRepository](../../src/data/contracts/explore-repository.ts). Resolved creators and page products are reused without new schemas, seed imports, or transport assumptions in UI components.
- Explicit requested implementation constraints carry into planning: Tailwind/CSS-variable tokens and primitives in `src/shared/ui/`; feed/interactions in `src/features/explore/`; TanStack Query `useInfiniteQuery` and optimistic cache ownership; IntersectionObserver with a Load more fallback; Vitest and React Testing Library. App composition selects repositories; shared UI remains independent of app/features and data remains independent of UI/routing.
- Source component files stay at most 199 physical lines including blanks/comments, with zero explicit `any` types and zero `eslint-disable` comments. Keep strict typing and Strict Mode safe effects. Run typecheck, lint, and tests before commits and a production build before delivery under the existing gates.
- URL owns committed criteria, Query owns server state and optimistic patches, local state owns item-local feedback, and Zustand is reserved for genuinely shared transient UI and normalized live prices; no duplicate server or criteria store is introduced.
- One simulated visitor per repository instance; interaction persistence matches the existing mock's reset/session lifecycle. Authentication, durable storage, checkout, product/profile navigation, and future shopping features are excluded.
- Search/debounce/URL controls and application live-stream subscription, price store, reconnect/status UI, live formatting tests, and live render-isolation evidence belong to later feature specifications. This milestone delivers the price-display boundary and fallback-formatting tests; later obligations remain mandatory.

## UI polish amendment (2026-12-07)
Polish the existing Explore experience without changing state ownership, stable test IDs, cache behavior, or render isolation. Use SVG actions, centered empty results, sticky glass search with inline clear and keyboard category pills, compact live status and semantic price cues. Product IDs remain in props/test IDs rather than visible copy, per the explicit UI polish request (overrides the earlier visible-ID requirement). Keep native category and disabled retry contracts accessible for compatibility. Video previews must have a styled play overlay and native controls.

## Desktop masonry amendment (2026-12-07)
At widths of 768px and above, distribute the ordered, deduplicated feed by index parity into two independent vertical columns. Preserve column membership and existing card instances on pagination append. Below that breakpoint, show one sequential stack. Use 20px spacing, retain semantic list/articles and stable IDs, and preserve interaction/price isolation. CSS multi-column flow and duplicate responsive card trees are excluded.
# Dark mode extension (2026-12-07)

Users can choose light/dark from an accessible header toggle beside live prices.
Persisted `ino-theme` values (`light`/`dark`) override the OS preference; absent,
invalid, or inaccessible storage falls back to the OS, then light if unavailable.
Apply the initial theme before paint without hydration errors. Follow OS changes
until an explicit choice is made. Storage failures must not break the toggle.
Solid cards, products, inputs, empty/error states, semantic badges, active actions,
and price cues must remain AA readable; only the sticky toolbar uses translucent
glass. Preserve keyboard focus, touch targets, test IDs, cache identity, and all
price render isolation/lifecycle guarantees. Verify persistence, startup, toggles,
cleanup and hydration with deterministic tests; capture 1440x900 and 375x812 dark
screenshots. No commits are authorized for this extension.

# Browser acceptance extension

Verify the existing Explore experience in desktop Chromium (1280x800) and mobile
Chromium (390x844): initial 20 posts and complete product details, pagination
without duplicate IDs, optimistic Like/Save counts and active states, combined
search/category URLs surviving reload, centered empty results and filter reset,
live price changes without replacing feed nodes, persistent dark mode, and no
horizontal overflow. Every journey must finish without browser console errors
or uncaught page errors. Existing deterministic Vitest coverage remains required;
browser coverage supplements rather than replaces race/rollback/render tests.
