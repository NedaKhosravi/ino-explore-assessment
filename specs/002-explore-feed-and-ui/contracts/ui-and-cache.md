# UI and cache contracts

These are planned application interfaces, not HTTP endpoints. Existing ExploreRepository signatures remain unchanged. No production implementation is included in this artifact.

## Public feature composition

`src/features/explore/index.ts` exposes ExploreFeed and types for committed criteria/dependencies. Criteria carries query string and category string/null compatible with ExploreFeedRequest. Dependencies carry a stable ExploreRepository and its session-scoped coordinator. The app supplies default empty criteria and owns adapter disposal. Future search composition supplies URL-derived criteria through this public boundary.

QueryClient comes from the existing provider. Never share a coordinator between different repository sessions or QueryClients. UI imports public data types only; only application composition imports concrete mock factories. Repository reads receive cursor, limit 20, query, category and signal. Mutations receive content ID and return action-specific authoritative values.

## Shared primitives

| Primitive | Contract |
| --- | --- |
| Button | Typed native button props, default type button, required stable test ID, visible text or accessible name, disabled semantics, pointer and overriding disabled cursor, focus ring; optional semantic variant |
| Input | Typed native input props, required id/label/test ID, associated visible label, native disabled behavior and explicit cursor styles |
| Badge | Generic semantic variant and readable content, noninteractive by default; feature maps domain stock statuses to variants/text |
| Spinner | Accessible status/name when standalone; decorative when inside an already labeled busy region; avoid duplicate announcements |
| Skeleton | Decorative loading shape hidden from assistive technology; parent announces loading once |
| Media | Source, meaningful alternative, stable test identity and optional sizing; lazy image with accessible failure fallback; does not import feature/data internals |

Every source component <=199 physical lines. No explicit any types or lint suppression comments. Reuse native controls and associated labels. Disabled behavior matches appearance; stock text communicates status independently of color. Shared semantic token mappings cover surfaces/text/border, accent/focus, stock meanings, type scale, spacing and radii.

## Feature component boundaries

- FeedItem: stable Content and product dependencies, repository/coordinator references, no feed-wide request or mutation result object. Memoized only for unchanged-item render isolation.
- ProductCard: readonly Product plus content scope for unique instance identity. Shows ID/title/brand/image/category/stock and ProductPrice; no navigation/purchase behavior is invented.
- ProductPrice: productId, fallback integer-minor price, currency. USD en-US formatting with explicit currency; future keyed live selector fits inside this boundary.
- ContentActions: independent Like/Save pressed state, counts, key-scoped pending state and local action-specific feedback. A retry explicitly invokes the failed action after rollback.
- FeedStatus: distinguish initial loading/error/empty, continuation loading/error and terminal state; loaded content remains mounted on page failure.

## Stable identities

| Element | data-testid convention |
| --- | --- |
| Feed / list / loading sentinel | explore-feed / explore-list / explore-sentinel |
| Feed item | content-{contentId} |
| Media / video | content-media-{contentId} |
| Product / price / stock | product-{contentId}-{productId} / price-{contentId}-{productId} / stock-{contentId}-{productId} |
| Like / Save | like-{contentId} / save-{contentId} |
| Action error / retry | {action}-error-{contentId} / {action}-retry-{contentId} |
| Initial retry / continuation retry / Load more | feed-retry / feed-next-retry / feed-load-more |
| Loading / empty / end status | feed-loading / feed-empty / feed-end |

Interactive native video also receives a stable ID; browser-generated native control internals are not authored DOM. Primitive consumers supply explicit IDs. No index-based keys/test identities.

## Cache transaction contract

Pure helpers accept InfiniteData of ExploreFeedPage with nullable string page parameters and typed Like or Save patches. They update existing caches only, never create missing queries, and retain pageParams and product maps. Prior snapshots record cache key, item ID and only affected action fields. Success patches all current matches; rollback restores affected captured fields while retaining other fields. If a previously captured cache was removed, do not resurrect it on failure.

An action lock is reserved before awaiting cancellation; duplicate calls are ignored while pending. Every settlement, setup error and disposal path releases owned resources. Mutation retry is false. Read cancellation plus revision validation prevents stale snapshots from replacing optimism or success. Final unlock resumes active initial reads cancelled by overlapping mutations; continuation remains explicitly retriable. Aborted transport results never enter the cache. Automatic error retries are disabled for reproducible user-controlled recovery.

## Verification ownership

RTL tests verify controls, ProductCard, feed lifecycle, repeated/concurrent mutation outcomes and failure feedback. Controlled scripted repositories test ignored cancellation and read/mutation races; mock controls stay at the test/app composition layer. Render instrumentation proves unrelated-item deltas of zero after initial Strict Mode baseline. Browser checks prove actual responsive layout/contrast/focus. Full live-price lifecycle and selector evidence belongs to the later price milestone.
