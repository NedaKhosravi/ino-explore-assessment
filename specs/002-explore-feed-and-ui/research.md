# Research: Explore feed and optimistic interactions

Status: design decisions, not implementation evidence. Repository inspection and delegated research completed 2026-12-06. No dependency changes.

## Infinite pages and cancellation

**Decision**: Criteria-specific keys; null initial cursor; limit 20; nextCursor for continuation. One synchronous load guard serves observer and button; use fetchNextPage with cancelRefetch false. Keep pages/pageParams intact.

**Rationale**: Concurrent pagination triggers must not cancel/restart each other or mix criteria. Current mock captures item snapshots before its controllable latency, so a read started before a toggle can be stale when it resolves. Forward and consume AbortSignal; check it after await even with a cancellation-ignoring substitute.

**Alternatives considered**: Observer-only navigation fails accessibility/fallback requirements. Cancellation alone does not cover new reads during a mutation. Merging criteria into a single key loses isolation.

Sources: [Infinite queries](https://tanstack.com/query/latest/docs/framework/react/guides/infinite-queries), [Query cancellation](https://tanstack.com/query/latest/docs/framework/react/guides/query-cancellation), [fetchNextPage options](https://tanstack.com/query/latest/docs/framework/react/reference/interfaces/FetchNextPageOptions).

## Optimistic fields and concurrency

**Decision**: Cancel conflicting Explore reads, snapshot only affected action fields, update existing matching caches immutably, reconcile action-specific authoritative response, and roll back only those prior fields. Acquire an item/action lock synchronously before cancellation. Disable automatic mutation retries.

**Rationale**: Like and Save return independent authoritative fields. Whole-feed rollback would erase concurrent successes. A shared guard also handles same-tick calls and repeated appearances where disabled UI alone is insufficient. Existing mock serialization is a backend policy; UI guards still belong to the consumer.

**Alternatives considered**: Snapshotting entire feed is unsafe. Global mutation locking unnecessarily disables independent actions. Automatic toggle retries could apply an inverse action after an ambiguous failure.

Sources: [Optimistic updates](https://tanstack.com/query/latest/docs/framework/react/guides/optimistic-updates), [QueryClient cache methods](https://tanstack.com/query/latest/docs/reference/QueryClient).

## Read/mutation coordination and liveness

**Decision**: A session-scoped coordinator stores locks, monotonic revision, abortable idle waiters and cancelled-read intent, never entities/counts. Query reads wait for idle and reject/reissue responses if revision changes during transport. Transactions patch success/rollback before releasing their locks and bump revision before waking waiters. Scope locks to QueryClient/repository pair; release even on setup failure or unmount.

**Rationale**: This protects both pending and newly started reads without an entity overlay journal. Transport cancellation may be ignored; revision checks catch obsolete snapshots independently. New reads may briefly wait for all actions; loaded content stays usable.

**Liveness requirement**: A later mutation can cancel a query already waiting for idle. On final unlock, resume cancelled active initial/refetch queries for still-current criteria exactly once; do not revive inactive criteria. Cancelled continuation leaves loaded content and an enabled Load more action, which can explicitly retry the same cursor. Never silently leave an initial query pending/idle. Dispose/reject waiters and remove abort listeners on cancellation. Test two overlapping mutations, new criteria selection between them, and cancellation of the waiting initial query.

**Alternatives considered**: Blanket invalidation on every settlement races other pending actions. An entity journal adds duplicate value ownership and reconciliation complexity. Suppressing reads forever after cancellation fails liveness.

Source: [Query cancellation](https://tanstack.com/query/latest/docs/framework/react/guides/query-cancellation). Coordinator revision/resumption behavior is project design, not a feature supplied automatically by Query.

## Stable rendering and price boundary

**Decision**: Keep Query structural sharing and immutable item/page patches; memoize only FeedItem with stable entity/product/dependency props. Reuse linked-product projections instead of inline arrays. Hooks' changing result objects remain outside memo boundaries. ProductPrice owns fallback formatting and the future per-product selector.

**Rationale**: An updated pages container must not render unaffected items. A stable prop boundary gives an observable zero-render target. Price rendering can later change without touching ProductCard layout.

**Alternatives considered**: Blanket memoization adds complexity without a demonstrated boundary. Feed-wide mutation state and whole-price-map subscriptions defeat isolation.

Sources: [Query render optimizations](https://tanstack.com/query/latest/docs/framework/react/guides/render-optimizations), [React memo](https://react.dev/reference/react/memo).

## Tokens, media, composition and scope

**Decision**: Shared CSS-variable tokens mapped to Tailwind theme utilities; native semantic primitives; readable stock text; image fallback plus native non-autoplay video. A fresh effect-owned repository/coordinator session is exposed only once ready; cleanup disposes it and Strict Mode replay creates a fresh session. Tests inject repositories through the same feature contract.

**Rationale**: Existing Tailwind setup needs no styling package. Effect-owned inert factory creation and disposal avoid leaving a disposed repository in state after Strict Mode replay. Shared UI imports no domain-specific app code. Keep stock-to-Badge mapping in the ProductCard feature if Badge accepts generic semantic variants.

**Alternatives considered**: A new component framework or global store is unnecessary for five primitives. Lazy-state factory plus immediate effect cleanup can reuse a disposed instance during replay. Search controls, live subscriptions and durable persistence are outside this milestone.

Repository sources: [types](../../src/data/types.ts), [repository](../../src/data/contracts/explore-repository.ts), [mock factories](../../src/data/mock/index.ts), [existing provider](../../src/app/providers.tsx). All planning unknowns are resolved.
