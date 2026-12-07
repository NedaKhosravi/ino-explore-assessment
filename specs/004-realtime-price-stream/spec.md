# Feature Specification: 04 — Real-Time Product Price Updates, Render Isolation, and Connection Lifecycle

**Feature Branch**: `feat/realtime-price-stream`

**Created**: 2026-12-07

**Status**: ready for implementation

**Input**: Show live product prices without refreshing or re-rendering the Explore feed, retain useful prices through connection failures, and prove isolated updates and complete cleanup.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - See current prices without disrupting discovery (Priority: P1)

As a visitor, I see current prices and a subtle indication of increases or decreases while continuing to browse and interact with content.

**Why this priority**: Live prices are useful only if discovery stays stable and responsive.

**Independent Test**: Display products A and B, including A in two feed items; deliver a controlled A update and inspect prices, render counts, and unchanged references.

**Acceptance Scenarios**:

1. **Given** no live price, **When** a card appears, **Then** its existing fallback price is correctly formatted in USD from integer cents.
2. **Given** visible instances of A and an unrelated B, **When** a newer price for A arrives, **Then** every A price display updates by the next rendered result without a feed request or refresh; B remains unchanged.
3. **Given** settled initial rendering, **When** only A receives an update, **Then** only A's price boundaries render; all product cards, parent feed items, and the feed list have zero additional renders, and unrelated price entries and cached-feed references retain identity.
4. **Given** a displayed price, **When** it increases or decreases, **Then** a reserved-space direction cue appears for 1 second, conveys meaning without color alone, respects reduced motion, and causes no layout shift.

### User Story 2 - Understand connection failures and recover (Priority: P1)

As a visitor, I can see whether prices are live, reconnecting, or disconnected, keep browsing with the last known prices, and retry after recovery stops.

**Why this priority**: Connection failures must not erase useful prices or misrepresent freshness.

**Independent Test**: Drive connection, a simulated drop, automatic recovery, retry exhaustion, and manual recovery using controlled outcomes and fake timers.

**Acceptance Scenarios**:

1. **Given** Explore is mounted, **When** status changes, **Then** a compact header badge accurately exposes connected, reconnecting, or disconnected status without rendering cards, price displays, feed items, or the feed list.
2. **Given** accepted live prices, **When** the stream drops, **Then** prices remain visible, the badge reports reconnecting during bounded recovery, and success resumes live updates without reloading the feed.
3. **Given** failed connection attempts, **When** all three scheduled retries fail, **Then** status settles at disconnected with no more automatic attempts and an accessible Retry action is available.
4. **Given** disconnected status, **When** I activate Retry, **Then** one recovery cycle starts; repeat activations cannot overlap recovery, retry is unavailable while connected/reconnecting, and success accepts newer updates.

### User Story 3 - Browse and leave without duplicate background work (Priority: P1)

As a visitor, I can change filters, load more items, and leave or revisit Explore without duplicate streams or updates from an old visit.

**Why this priority**: Lifecycle ownership prevents leaks and misleading updates.

**Independent Test**: Mount under Strict Mode, change criteria/pages, unmount while connected and reconnecting, advance timers, and invoke captured obsolete callbacks.

**Acceptance Scenarios**:

1. **Given** an active session, **When** cards mount/unmount, pagination advances, or criteria change, **Then** one shared client retains exactly one active price subscription and one active status subscription without restarting the stream.
2. **Given** event or reconnect work, **When** Explore unmounts, **Then** listeners and owned stream/feedback timers are removed, recovery stops, and later callbacks cannot change price/status state.
3. **Given** Strict Mode replay or a fresh visit, **When** a new session starts, **Then** it has one active shared stream, no old listeners, and no price-ordering state inherited from a disposed session.

### Edge Cases

- Multiple cards for the same product share its accepted live price but preserve content/product-based test identities. Valid updates for currently hidden products remain available when they become visible within the same session.
- Per product, first accepted event at a timestamp wins. Duplicate, equal-timestamp conflicting, and older events are complete no-ops; ordering survives reconnects.
- A newer event with the same price advances freshness without direction feedback. First changed live values compare against the displayed fallback; subsequent changes compare against the prior accepted live value.
- Successive changes restart the local 1-second feedback period. Expiry may render only that price boundary; no feedback timer survives its unmount.
- Zero cents is valid. Negative, fractional, non-finite, or unsafe-integer prices, invalid timestamps, and malformed events must not corrupt state or break the feed.
- Last known prices survive disconnection, exhaustion, and filter changes. Fresh sessions start from fallbacks so a reset mock timestamp sequence is not rejected by stale ordering state.
- Cleanup during pending recovery or late callbacks is idempotent and cannot reactivate disposed work. Exhaustion must not trigger a new automatic recovery cycle.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Maintain dedicated normalized Zustand live-price state keyed by `productId`, separate from TanStack Query. Entries MUST contain integer-cent `price`, optional `previousPrice`, and epoch-millisecond `updatedAt` derived from the existing UTC ISO event timestamp. Preserve the `PriceUpdateEvent` transport contract.
- **FR-002**: Accept strictly newer timestamps per product atomically, recording the prior accepted price when present. Replace only the affected entry, preserving all other entry references. Rejected, duplicate/older, and other no-op events MUST preserve the exact store root and produce zero store notifications. Atomic Zustand selectors MUST enforce zero unrelated component re-renders: status changes must not re-render price displays/cards/feed, and price changes must not re-render unrelated displays or the status subscriber.
- **FR-003**: The smallest existing `ProductPrice` boundary inside `ProductCard` MUST subscribe only to its product slice through an atomic selector, such as `useProductLivePrice(productId)`, using stable primitives or appropriate equality. Cards, feed items, and lists MUST NOT subscribe to the entire price map or connection state.
- **FR-004**: Display accepted live prices or the existing fallback, retaining currency formatting and every ProductCard field. All mounted instances of the affected product MUST update immediately without feed invalidation, refetch, or cache writes. Preserve Query pages, content, product objects, and unrelated price-entry references.
- **FR-005**: Changed prices MUST expose the 1-second non-color-only up/down cue in Story 1, reserve layout space, offer an accessible textual equivalent, and respect reduced motion. Unchanged prices MUST NOT trigger feedback. Feedback state/timers remain local to the isolated price boundary.
- **FR-006**: Subscribe to injected `PriceStreamClient` once at the Explore feature boundary, with one price listener and one status listener, never per card. Initialize status through the public contract without missing synchronous connect notifications. App composition owns adapter creation/disposal; UI MUST NOT import seeds or transport internals.
- **FR-007**: Reuse the adapter's recovery policy without a competing retry loop: default events every 2 seconds, three retries delayed by 1, 2, and 4 seconds after preceding failure, then disconnected until explicit retry. The header alone subscribes to status and exposes an announced compact badge and manual retry while disconnected. Repeated retry MUST NOT overlap recovery; retain prices throughout.
- **FR-008**: Cleanup MUST unsubscribe both listeners, stop owned stream/reconnect work, clear feedback timers, and guard against obsolete callbacks after unmount/session replacement. Strict Mode MUST leave one active shared stream after replay. Criteria, pagination, and card lifetimes MUST NOT restart it. Fresh sessions MUST not inherit disposed-session prices/status.
- **FR-009**: Preserve search/URL behavior, pagination, and independent optimistic Like/Save operations. Live/status events MUST NOT overwrite interaction fields or replace feed data; interaction completion/rollback MUST NOT reset live prices. Preserve existing accessibility, test identities, and fallback formatting.
- **FR-010**: Deterministic Vitest/React Testing Library verification MUST cover matching updates, repeated product instances, zero unrelated renders, unchanged entry/cache references, duplicate/out-of-order and invalid events, fallback/live formatting, feedback direction/expiry, status-only isolation, recovery/exhaustion/manual retry, and cleanup while connected/reconnecting including Strict Mode and obsolete callbacks. Use controlled events/outcomes, fake timers, and render instrumentation. Record actual render/reference evidence and concrete memoization justifications in `docs/performance/` during implementation.

### Key Entities *(include if feature involves data)*

- **PriceUpdateEvent**: Existing product ID, integer-cent new price, and UTC ISO timestamp delivered through the public client.
- **Live price entry**: Latest accepted price, optional previous accepted price, and numeric ordering timestamp for one product in an active session; fallback remains owned by existing product data.
- **Connection status**: Connected, reconnecting, or disconnected state independently observed by the header.
- **Explore stream session**: One shared client lifecycle with paired subscriptions, bounded adapter-owned recovery, and deterministic cleanup, independent of visible card count or criteria.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Every controlled accepted update shows the correct price in all matching visible instances by the next rendered result, with zero extra feed requests and zero feed-data changes.
- **SC-002**: After a settled baseline, an A-only event yields zero additional renders for B's price, every product card, every parent feed item, and the feed list; unrelated entry/cache references remain identical. Status-only transitions yield zero renders in those boundaries and all price displays.
- **SC-003**: Every tested connection transition is accurately indicated; recovery resumes updates, three failed scheduled retries stop automatic work, and one manual activation starts a new bounded cycle without clearing prices.
- **SC-004**: Lifecycle replay, criteria changes, and pagination leave one active shared stream and paired subscriptions. Unmount leaves zero owned listeners/timers and zero price/status changes from obsolete callbacks, including during recovery.
- **SC-005**: Every duplicate/older event leaves values and references unchanged; every changed price shows the correct cue for 1 second without layout displacement, while unchanged-price events show no direction cue.
- **SC-006**: At 320px and 1280px widths, badge/retry and price feedback remain readable without horizontal page scrolling; Retry is keyboard-operable with visible focus and accurate disabled behavior, and assistive technology can access status.

## Assumptions

- [AGENTS.md](../../AGENTS.md), the actual repository filename, and [constitution v1.0.0](../../.specify/memory/constitution.md) remain authoritative. Every introduced/changed source file stays below 200 physical lines, with zero explicit `any` and zero `eslint-disable` comments. Preserve entity-based `data-testid` values; new controls require stable test IDs, `cursor-pointer`, and overriding `cursor-not-allowed` plus disabled behavior when disabled. Preserve semantic controls, ARIA, focus, contrast, and touch targets.
- Depends on implemented [feature 01](../001-data-layer-and-mock-api/spec.md), [feature 02](../002-explore-feed-and-ui/spec.md), and [feature 03](../003-search-and-url-sync/spec.md). Reuse [PriceStreamClient](../../src/data/contracts/price-stream-client.ts), [domain units/events](../../src/data/types.ts), the [ProductPrice boundary](../../src/features/explore/product-price.tsx), and [Explore public contracts](../../src/features/explore/index.ts). Mock controls already support event injection, connection outcomes, disconnects, and listener counts; replacing adapters must require no card changes.
- Mandated architecture/state constraints above are supplied requirements; exact store API, module decomposition, and justified memoization belong in planning. No duplicated URL or Query state enters Zustand.
- Scope is mock-stream integration and evidence within the assessment window. Production networking, persistent/cross-tab prices, charts, currency conversion, inventory streaming, and future commerce features are excluded. Existing USD cents and session-scoped lifetime remain unchanged.
- This specification does not claim implementation evidence. Planning/tasks MUST preserve required coverage and update PROJECT_MAP.md for introduced paths. Implementation delivery requires actual typecheck, lint, test, production-build, and hygiene results; commit/push gates remain mandatory. No source implementation, plan, or tasks are created by this request.

## UI polish amendment (2026-12-07)
Polish the existing Explore experience without changing state ownership, stable test IDs, cache behavior, or render isolation. Use SVG actions, centered empty results, sticky glass search with inline clear and keyboard category pills, compact live status and semantic price cues. Product IDs remain in props/test IDs rather than visible copy, per the explicit UI polish request (overrides the earlier visible-ID requirement). Keep native category and disabled retry contracts accessible for compatibility. Video previews must have a styled play overlay and native controls.
