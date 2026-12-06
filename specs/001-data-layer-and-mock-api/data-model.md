# Data model

## Scalar rules

- IDs: nonempty strings, unique within each entity kind; compare ordinally for ordering. Never use array indices as identities.
- Time: canonical UTC ISO 8601 with milliseconds; validate round-trip through date parsing. Logical stream epoch is `2026-01-01T00:00:00.000Z`, advanced by event sequence milliseconds.
- Money: nonnegative safe integer minor units, USD in the fixture; currency typed as `USD` initially. A value of 1299 means USD 12.99. Events inherit currency. No floating-point major-unit arithmetic.
- Categories: `fashion`, `beauty`, `home`, `electronics`, `fitness`; filter input remains a string so unknown categories can yield empty results.
- Media: `image | video`. Stock: `in_stock | low_stock | out_of_stock`. Counts: nonnegative safe integers; an active flag requires a count of at least one.
- URLs: nonempty valid HTTP(S) references. Fixed documented image/avatar/media references; tests validate references without fetching them.

## Entities

| Entity | Fields | Relationships and validation |
| --- | --- | --- |
| Creator | `id`, `displayName`, `avatar`: strings | Nonempty display name and valid avatar reference; 8 distinct creators. |
| Product | `id`, `title`, `brand`, `image`: strings; `price`: number; `currency`: USD; `category`: Category; `stockStatus`: StockStatus | 30 products across all five categories and all stock statuses; nonempty title/brand, valid image/money. |
| ContentRecord (stored) | `id`, `creatorId`, `caption`, `mediaUrl`, `publishedAt`: strings; `mediaType`: MediaType; `likeCount`, `saveCount`: numbers; `isLiked`, `isSaved`: booleans; `productIds`: readonly nonempty string tuple | Exactly 36 posts; existing creator, unique existing product IDs; valid media/time/counts; varied captions and publication dates. |
| Content (resolved) | `id`, `creatorId`, `caption`, `mediaUrl`, `publishedAt`: strings; `mediaType`: MediaType; `likeCount`, `saveCount`: numbers; `isLiked`, `isSaved`: booleans; `productIds`: readonly nonempty string tuple; readonly `creator`: Creator | Inherits the corresponding ContentRecord field constraints and scalar rules. Resolved creator ID must equal `creatorId`. Linked products supplied separately in the feed's product map. |
| PriceUpdateEvent | `productId`, `timestamp`: strings; `newPrice`: number | Existing catalog product, valid timestamp and minor-unit amount; independent from seed product price. |

All fields and nested collections are readonly. Seed assembly validates all relationships once. Freeze records, nested arrays, maps represented as readonly records, and result envelopes before exposure. Never expose mutable Map instances. Mutations replace only affected content records; creator/product references and unaffected content records survive. Read snapshots may intentionally retain an older immutable record when a mutation completes before that read resolves.

## Result objects

- `ExploreFeedPage`: readonly resolved content `items`, readonly product lookup `products` containing every product referenced by that page, and `nextCursor: string | null`. Empty pages contain empty items/product lookup and null cursor.
- `LikeResult`: `contentId`, `isLiked`, `likeCount` only. `SaveResult`: `contentId`, `isSaved`, `saveCount` only. Action-specific results prevent independent-field reconciliation mistakes.
- `DataError`: `code`, `message`, optional `operation` and `contentId`; code union `validation | not_found | cancelled | simulated_failure`. Use Error subclass plus an unknown-narrowing guard; promise rejections are not implicitly typed by TypeScript.
- `Cursor` (mock internal) has the exact readonly schema below. `Cursor.version` must equal 1; `Cursor.query` is the trimmed, lowercased query (empty string means no query); `Cursor.category` is the exact category identifier or null for all categories; `Cursor.offset` is a nonnegative safe integer no greater than the filtered result length. Validate decoded values from unknown input. The cursor is opaque to consumers and excludes page size, allowing size changes between pages. Reset invalidates outstanding work; fixed catalog semantics keep existing valid cursors usable.

```ts
interface Cursor {
  readonly version: 1;
  readonly query: string;
  readonly category: string | null;
  readonly offset: number;
}
```

## State transitions

| State/action | Outcome |
| --- | --- |
| Unlike → successful Like | `isLiked=true`, count +1. |
| Liked → successful Like | `isLiked=false`, count -1. |
| Unsaved/saved → successful Save | Corresponding flag flips and count +/-1. |
| Failed or reset-cancelled mutation | No commit; following same-action call can proceed. |
| Idle/disconnected → connect | One connection attempt; success connected, failure begins bounded recovery. |
| Connected → unexpected loss | Disconnected notification, then reconnecting while recovery is scheduled. |
| Recovery failure | Schedule next 1/2/4-second delay; after third failed retry disconnected, no work scheduled. |
| Exhausted → retry | Fresh recovery budget; immediate connection attempt followed by bounded recovery if needed. |
| Any live state → intentional disconnect | Disconnected; stop event and retry timers. Keep registrations for explicit reconnect. |
| Any live state → dispose | Terminal internal disposed flag; clear all timers/listeners and invalidate queued callbacks. New sessions require a new factory instance. |

The adapter emits equal/older injected timestamps without changing default sequence state. The later price store accepts strictly newer per-product events, preserves first accepted values on ties, retains live values through disconnection, and otherwise falls back to seed price. No live-price map is introduced here.
