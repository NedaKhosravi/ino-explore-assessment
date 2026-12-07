# Contracts: Live Prices and Explore Composition

These interfaces are implemented by Feature 04. Existing public PriceStreamClient and PriceUpdateEvent signatures remain unchanged.

## Service contract

Consume `PriceStreamClient` from `@/data`: getStatus, subscribePrice, subscribeStatus, connect, disconnect, retry, dispose. Each subscription returns its own idempotent unsubscribe function. The provider owns one registration of each kind. No card imports or calls this contract. The app creates the concrete mock through `@/data/mock` and owns terminal disposal.

Subscription ordering: register guarded listeners, read current status, call connect, and synchronize final getStatus if necessary. Cleanup invalidates callbacks before unsubscribing and disconnecting. A synchronous status notification during connect must not be lost. Retry is callable only while binding is active and client's current status is disconnected; client status, not a stale rendered badge value, guards repeated invocation. No UI retry timer.

## Public Explore composition

Public exports from `src/features/explore/index.ts`:

| Export | Contract |
| --- | --- |
| createPriceStore | Factory returning a fresh typed vanilla store with prices/status and atomic actions; no side effects or active timers |
| PriceProvider | Client boundary accepting stable store, client, and ReactNode children; binds in an effect and supplies stable handles through context |
| LivePriceStatus | Uses provider status only and invokes guarded retry; no feed/query subscription |
| PriceStore / PriceState / LivePriceEntry | Explicit public types needed by composition and tests |

Keep useProductLivePrice and binding/feedback helpers internal unless an actual external consumer requires them. Existing ExploreFeed props and ExploreDependencies remain unchanged; live prices flow through scoped context, not feed/item/card props.

App createSession returns existing repository/coordinator plus priceStore/client and idempotent dispose. Existing injected factories in app lifecycle tests must implement the expanded app-session type. PriceProvider cleanup uses disconnect; app session dispose uses client.dispose plus existing coordinator/repository disposal. Never construct/connect clients while rendering, and never publish an effect-created session after its cleanup.

Standalone cards/feed without provider retain fallback-only behavior through a permanently empty read-only store, with no mutable global live state, stream, or subscriptions to an adapter. Production app always supplies its scoped provider. Two providers must remain independent.

## Price display

Preserve ProductPrice props: productId, fallbackPrice, currency, contentId. Preserve existing `price-${contentId}-${productId}` test ID, `product-${contentId}-${productId}` card ID, and content-based IDs. Format integer cents through en-US USD currency formatting and retain visible USD label. Every ProductCard field remains visible.

The price selector returns `state.prices[productId]` or undefined, retaining snapshot identity for unrelated updates. No selector returns a new object for each store evaluation. No price event calls Query invalidation, setQueryData, repository reads, or any optimistic transaction helper.

Feedback reserves stable space and uses an up/down cue plus meaningful text. Stable ID: `price-change-${contentId}-${productId}`. A polite atomic price region conveys changed value/direction without declaring the feed itself live. Same-price newer events create no cue and preserve any active cue to its original expiry; historic cached entries do not flash on mount. No animation is required; any future animation must respect reduced motion. All timer work is local and cancellable.

## Connection header UI

Compose the existing static heading as a ReactNode slot inside ExploreClient's header with LivePriceStatus; the server page retains main and Suspense composition. Keep heading visible while preparing the session. Do not pass client/store/function props across the server/client boundary.

| Element | Stable test ID | Behavior |
| --- | --- | --- |
| Status region | `price-stream-status` | role=status, polite announcement; Live prices / Reconnecting prices / Prices disconnected |
| Badge | `price-stream-badge` | Connected/reconnecting/disconnected label with readable contrast and non-color-only meaning |
| Retry | `price-stream-retry` | Native shared Button, Retry live prices accessible name; enabled disconnected, disabled connected/reconnecting |

Reserve header action space; keep Retry mounted across statuses so keyboard focus is not lost when recovery starts. Use real disabled state and the shared explicit cursor-pointer/disabled:cursor-not-allowed styles. No new retry controls on individual cards. Status changes cannot alter context value identity or render the provider's descendants.

## Observable invariants and test evidence

1. A-only updates may render all visible A price instances and their local feedback, but zero ProductCard, FeedItem, FeedList, or B price boundaries. Feedback expiry is measured separately.
2. Status-only transitions render the header subscriber, zero price/card/item/list boundaries. Underlying store root notifications are not a claim that every React selector must render.
3. Unrelated entry references, Query root/pages/products/content and repository request counts are unchanged by price/status delivery.
4. Ignored/rejected events return identical store root and produce zero store notifications. Accepted updates affect exactly one entry.
5. One active session has two adapter registrations total. Criteria, pagination, or card removal does not replace them. Cleanup removes both and stops owned interval/reconnect/feedback timers.
6. Controlled stale callbacks after release cannot mutate old or replacement-session state. Replay uses reversible binding cleanup; owner disposal remains terminal and idempotent.
7. All new/changed source files remain at most 199 physical lines, with no explicit any or eslint-disable comments. IDs, keyboard/ARIA, focus, real disabled state and cursor rules apply to every new interactive control.
