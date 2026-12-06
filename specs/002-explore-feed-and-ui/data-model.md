# Data model and state transitions

Reuse public [domain types](../../src/data/types.ts) and [repository contracts](../../src/data/contracts/explore-repository.ts); no domain schema or backend changes.

## Entities and relations

| Entity | Fields and validation | Relationships |
| --- | --- | --- |
| Content | Stable id, creatorId, resolved creator, caption, mediaUrl, image/video mediaType, ISO UTC publishedAt, nonnegative integer likeCount/saveCount, isLiked/isSaved | One creator, one or more productIds |
| Creator | id, displayName, avatar | Shared by content |
| Product | id, title, brand, image, nonnegative integer price in minor units, USD currency, known category, in_stock/low_stock/out_of_stock | Linked to multiple content items |
| ExploreFeedPage | readonly items, products keyed by id, opaque nextCursor or null | All referenced products resolve through returned maps |
| LikeResult | Matching contentId, isLiked, nonnegative integer likeCount | Patches only Like |
| SaveResult | Matching contentId, isSaved, nonnegative integer saveCount | Patches only Save |

Currency formatting divides minor units by 100 and uses en-US USD with two decimals, plus explicit USD text. Preserve zero prices/counts. Product ID remains visible. Do not copy/mutate domain objects in presentation or reinterpret dates as local unspecified timestamps.

## Query-owned state

Key: `['explore', 'feed', normalizedQuery, categoryOrNull]`. Empty query is empty string; empty category is null. InfiniteData contains pages and pageParams; initial cursor is null. A new criteria key starts from null. Never concatenate pages from another key. No placeholder previous-criteria content is displayed as current results.

Deduplicated projection keeps first-seen content ID order; a content item displays all linked products. The same product in different content is legitimate, while the same content ID twice is not. Preserve untouched item, creator, product, product-map and page references during action patches. Return the original cache object when nothing matches.

## Interaction state machine

1. Idle -> reserve contentId/action lock synchronously; reject duplicate invocation.
2. Preparing -> cancel conflicting reads, capture selected prior flag/count per cached occurrence, apply optimistic inverse and +/-1 count. Failures before transport release the guard without partial cache damage.
3. Pending -> invoke exactly one repository toggle, with no automatic retries. The other action and other items may run independently.
4. Success -> verify matching result identity, merge only selected authoritative fields into every matching current cache occurrence, clear that action's error.
5. Failure -> restore captured selected fields only; preserve independent action/entity changes; announce action-specific error.
6. Finally -> bump revision/release lock after cache reconciliation; resume cancelled current initial reads at final unlock. Explicit retry begins a fresh transaction after rollback.

Prior snapshots are transient mutation context, not a second entity store. Same item/action cannot have a later transaction before its predecessor releases, so an older failed transaction cannot overwrite a newer successful one. Like and Save use disjoint fields. Counts never go below zero; invalid contract results are treated as errors rather than silently displayed.

## Coordinator metadata

Per QueryClient/repository session: pending item/action keys, revision integer, abortable idle waiters, and active initial-read resumption intent. Key-scoped busy subscribers only; no entity fields or entire-map subscribers. Revision changes on mutation begin and finalization. Transport read captures revision after waiting for idle; returns only if revision remains current and signal remains active, otherwise retries after idle or rejects cancellation.

Cancelled next-page requests keep the previous cursor retriable via Load more. Cancelled initial reads for active current keys restart exactly once after final unlock. Unmounted/inactive criteria must not restart. Dispose removes listeners and settles waiters; late component-local feedback is suppressed without skipping required cache transaction cleanup.

## Presentation-only local state

Media failure, action-specific error feedback and focus remain local. Busy state derives from shared per-action coordination so duplicate appearances agree. Loading/error/empty/terminal derives from Query, not copied booleans. Input value/focus stays local until a later URL feature defines committed drafts. No Zustand store is introduced here.

## Deferred price state

ProductPrice receives productId, fallback price and currency. No current live price state is created. A later normalized Zustand store will provide newer per-product prices with timestamp ordering; only ProductPrice subscribes, including repeated instances, without cache rewrites or card/feed subscriptions.
