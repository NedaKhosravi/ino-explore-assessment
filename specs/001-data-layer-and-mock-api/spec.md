# Feature Specification: 01 — Data Layer, Seed Dataset, Swappable Mock API, and Real-Time Price Stream Adapter

**Feature Branch**: `feat/data-layer-and-mock-api`

**Created**: 2026-12-06

**Status**: Implemented and verified (data-service scope)

**Input**: Strict domain contracts, realistic deterministic seeds, a replaceable Explore repository, and a controllable price stream for offline development and reliable acceptance testing.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Browse and find consistent content (Priority: P1)

As an Explore visitor, I need creator content with linked products and predictable search and pages so I can discover relevant products without missing or repeated content.

**Why this priority**: Every subsequent feed interaction depends on valid, discoverable data.

**Independent Test**: Retrieve the dataset through the public repository, traverse its pages, and exercise each search field and category combination without UI or external services.

**Acceptance Scenarios**:

1. **Given** a fresh dataset, **When** requesting 20 items and following its cursor, **Then** pages contain 20 and 16 distinct content items, all creator/product references resolve, and the final cursor signals completion.
2. **Given** known caption, creator-name, and product-title matches, **When** searching each and combining search with a category, **Then** only matching content returns in stable order; unmatched criteria return an empty terminal page.
3. **Given** a pending read, **When** aborted, **Then** it rejects as cancellation without returning a successful page; an unrelated request still completes normally.
4. **Given** differently filtered requests, **When** the older request completes last, **Then** each result remains associated with its original criteria without mixing pages.

### User Story 2 - Receive dependable Like and Save results (Priority: P2)

As a visitor, I need authoritative interaction states and reproducible failures so the later interface can confirm changes or recover reliably.

**Why this priority**: Predictable mutation behavior enables trustworthy optimistic feedback and rollback testing.

**Independent Test**: Toggle both actions, repeat them concurrently, and force a selected failure through the repository; inspect subsequent reads.

**Acceptance Scenarios**:

1. **Given** a content item, **When** Like or Save succeeds, **Then** its selected flag flips, its count changes by exactly one, and the response and later reads agree; toggling again restores original values.
2. **Given** a configured failure for one action, **When** it runs, **Then** it returns a typed failure and changes no persisted flag/count; a successful independent action remains intact.
3. **Given** overlapping toggles on the same content/action, **When** they settle, **Then** successful toggles apply in invocation order, failed toggles have no effect, counts remain nonnegative, and Like and Save do not overwrite each other.

### User Story 3 - Receive and recover live price updates (Priority: P1)

As a visitor, I need changing product prices and clear connection status so discovery can continue through interruptions without losing known prices.

**Why this priority**: The adapter contract enables the assessment's highest-weight real-time requirement.

**Independent Test**: Subscribe with controlled time, observe catalog price events, trigger disconnection/recovery, exhaust retries, retry explicitly, and dispose the session.

**Acceptance Scenarios**:

1. **Given** a connected subscription, **When** a configured interval elapses, **Then** a valid catalog price event arrives and seed/feed prices remain unchanged.
2. **Given** a recoverable interruption, **When** reconnect attempts run, **Then** status moves through disconnected and reconnecting to connected without duplicate event sources.
3. **Given** repeated connection failures, **When** the retry limit is reached, **Then** status remains disconnected with no scheduled retries until explicit retry starts a new bounded cycle.
4. **Given** an active or reconnecting session, **When** unsubscribe/disposal runs repeatedly, **Then** listeners and pending work are released and no further callbacks occur; a new session can start cleanly.

### Edge Cases

- Empty/whitespace search acts as no query; matching is case-insensitive. Unknown categories yield empty results.
- Missing cursor starts a result set; malformed cursors, cursors for different criteria, and invalid limits return typed validation errors.
- Already-aborted signals reject immediately; aborting one read cannot cancel another or mutate stored data.
- Unknown content IDs return not-found failures; selected simulated failures never partially mutate data.
- Equal publication times have a stable ID tie-breaker; repeated reads and resets produce the same page boundaries.
- Unknown product IDs, invalid/negative prices, and invalid timestamps are rejected at the stream boundary. Duplicate and older valid events can be injected to test downstream ordering.
- Unsubscribing one listener preserves other listeners; final disposal during backoff prevents reconnection and late callbacks.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Define strict TypeScript contracts for the entities below, operation inputs, paginated results, authoritative mutation results, connection status, subscriptions, and distinguishable validation, not-found, cancellation, and simulated-service errors. Explicit `any` and lint suppression comments are prohibited.
- **FR-002**: Supply exactly 36 varied content items, at least 30 products, and at least 8 creators, with unique stable IDs, valid media/avatar/image references, at least three categories, and all three stock statuses. Each content item links one or more products; all references resolve and resolved creators agree with `creatorId`.
- **FR-003**: Resetting a mock instance MUST reproduce IDs, ordering, counts, flags, prices, and configured event/failure sequences. Instances MUST be isolated; consumers MUST NOT mutate internal seeds through returned results. No credentials or external backend may be required.
- **FR-004**: Expose replaceable `ExploreRepository` and `PriceStreamClient` contracts in `src/data/`. Consumers depend only on public contracts; replacements are selected at the application composition boundary without UI changes. Data MUST NOT import UI/routing, and UI MUST NOT import seeds or transport internals.
- **FR-005**: `getExploreFeed({ cursor, limit, query, category, signal })` MUST return ordered content, resolved creators and linked products, and `nextCursor` (null at completion). Default limit is 20; accepted limits are integers 1–100. Order is descending `publishedAt`, then ascending ID. Unchanged criteria yield disjoint pages covering every match exactly once. Cursors are bound to normalized query/category; changed criteria start without a cursor.
- **FR-006**: Search MUST trim the query and perform case-insensitive substring matching across caption, creator `displayName`, or any linked product title. Category matches any linked product's category and combines with search using AND. Matching content appears once with all linked products, including products outside the selected category.
- **FR-007**: Reads MUST honor `AbortSignal` before and during latency, release pending request work on cancellation, and isolate concurrent criteria. Provide controllable latency, selected read failures, and deterministic completion ordering so later consumers can verify stale-result protection even with a replacement transport that ignores cancellation.
- **FR-008**: `toggleLike(contentId)` and `toggleSave(contentId)` MUST return the content ID and authoritative state/count for the selected action. Success atomically flips that flag and adjusts its count by +1 or -1 without changing the independent action or other items. Counts are nonnegative integers; active flags imply counts of at least one. Same-item/action calls are serialized in invocation order; a failure does not block the next call.
- **FR-009**: Mock controls MUST allow per-instance latency, reset, and deterministic next/nth-operation failures scoped to reads, Like, or Save and optionally a content ID. A rule registered for an already-reserved matching call ordinal MUST remain inactive until the next reset without throwing or changing that call. Document exact invocation sequences and outcomes so reviewers can reproduce success and recovery without editing source or relying on randomness.
- **FR-010**: The stream MUST periodically emit `PriceUpdateEvent` values for catalog products with configurable timing and reproducible selection/prices. Events MUST NOT mutate repository/seed product prices or feed results; seed prices remain the fallback until a consumer accepts a live event.
- **FR-011**: Expose current connection status and notifications for `connected`, `disconnected`, and `reconnecting`, plus manual/simulated disconnect, reconnect, and retry controls. Unexpected disconnect permits at most three automatic retries after 1, 2, and 4 seconds; exhaustion remains disconnected until explicit retry. Intentional disconnect cancels automatic recovery until explicit reconnect/retry. Timing and outcomes MUST be controllable for tests.
- **FR-012**: Support one shared stream session with multiple listeners, idempotent unsubscribe and final disposal, and complete timer/listener/reconnect cleanup. Repeated setup/cleanup, including Strict Mode lifecycle sequences, MUST NOT duplicate the active event source or deliver callbacks after disposal.
- **FR-013**: Default events MUST have strictly increasing timestamps per product. The consumer ordering contract accepts only timestamps newer than the last accepted timestamp; equal timestamps retain the first accepted event even when prices differ. Controls MUST support duplicate/older event injection and connection failures for later integration tests. Disconnection does not instruct consumers to erase last known prices.
- **FR-014**: Verification MUST cover seed integrity, pagination/search/filter boundaries, cancellation and ordered completion, mutation success/failure/concurrency, adapter substitutability, stream status/retry exhaustion, and disposal with controlled time/events. Planning MUST retain all constitution quality gates and identify later UI/state integration tests separately.

### Key Entities *(include if feature involves data)*

| Entity | Required attributes and meaning |
| --- | --- |
| `Creator` | `id`, `displayName`, `avatar`; reusable creator identity. |
| `Product` | `id`, `title`, `brand`, `image`, `price`, `currency`, `category`, `stockStatus`; purchasable catalog item. |
| `Content` | `id`, `creatorId`, resolved `creator`, `caption`, `mediaUrl`, `mediaType`, `publishedAt`, `likeCount`, `isLiked`, `saveCount`, `isSaved`, `productIds`; discoverable post and interaction state. |
| `PriceUpdateEvent` | `productId`, `newPrice`, `timestamp`; independent replacement price for one existing product. |

IDs are nonempty stable strings. Media types are `image` or `video`; stock statuses are `in_stock`, `low_stock`, or `out_of_stock`. Prices are nonnegative safe integers in currency minor units; `currency` is an ISO 4217 code, with USD (two decimal places) used throughout the initial dataset. Events inherit product currency. `publishedAt` and event `timestamp` are ISO 8601 UTC strings with millisecond precision (`YYYY-MM-DDTHH:mm:ss.sssZ`). Categories use a documented finite set of stable string identifiers.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A reviewer can traverse all 36 content items in two default pages (20 + 16) with zero duplicates, missing references, or inconsistent resolved creators; catalog totals meet 30 products and 8 creators.
- **SC-002**: Caption, creator-name, and product-title searches each return expected matches; combined-category, empty-result, and page-boundary fixtures pass in 100% of deterministic acceptance cases.
- **SC-003**: Every successful Like/Save changes exactly its own flag/count, every forced failure leaves stored values intact, and repeated/concurrent scenarios reproduce the same final state across resets.
- **SC-004**: Reviewers can reproduce connected delivery, interruption, recovery, three-attempt exhaustion, and explicit retry; after final disposal, advancing time produces zero callbacks and zero remaining session listeners or scheduled work.
- **SC-005**: The same public-operation acceptance cases can run against a substitute repository/stream without changes to consumer behavior or dependencies on mock internals.

## Assumptions

- [AGENTS.md](../../AGENTS.md) (the actual repository filename) and [constitution v1.0.0](../../.specify/memory/constitution.md) govern this feature. This specification adds no UI components and waives no component, accessibility, test-ID, cursor, or verification rules.
- One simulated visitor per mock instance; mutations persist until reset. Authentication, durable storage, real HTTP/WebSocket services, and future shopping features are excluded.
- This milestone supplies contracts and controllable adapter behavior. Later Explore, Search/URL, and Real-Time integration milestones own optimistic cache patches/rollback, debounce/navigation and stale-response guards, the normalized live-price store, shared application lifecycle, and measured per-product render/reference isolation. These remain mandatory project requirements.
- In later integration, Query owns server results, URL owns committed search/category, local state owns drafts, and Zustand owns shared transient UI and live prices. The data layer owns none of those UI stores. Cancellation alone does not provide application-level stale-response protection.
- Media may use documented external hosts; backend behavior and timing tests remain independent of network access. Repository defaults and failure-control usage will be documented during implementation; implementation design belongs in `plan.md`.
