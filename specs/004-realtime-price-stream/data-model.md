# Data Model: Feature 04

## Ownership

| State | Owner | Lifetime |
| --- | --- | --- |
| Products, fallback prices, content and optimistic actions | Existing TanStack Query cache/repository | Existing query/session policy |
| Committed search/category | URL | Navigation/history |
| Input drafts | Existing local search hooks | Mounted controls |
| Live entries and connection status | Dedicated Zustand store | One active Explore session |
| Feedback direction and expiry | Local ProductPrice hook | One mounted display |
| Client, registrations and callback generation | Explore binding/app owner | Binding/session respectively |

## Existing event

PriceUpdateEvent remains `{ productId: string; newPrice: number; timestamp: string }` from the public data contract. newPrice is nonnegative safe-integer USD cents; timestamp is canonical UTC ISO with milliseconds (`YYYY-MM-DDTHH:mm:ss.sssZ`). Parse only a nonblank string productId, valid safe integer price, and an ISO string that round-trips exactly through Date parsing. Malformed unknown input is rejected without throwing into rendering or publishing a change. The adapter remains responsible for catalog membership; the feature must not import a seed list or reject an otherwise valid event because its card is hidden.

## LivePriceEntry

| Field | Type | Meaning |
| --- | --- | --- |
| price | number | Latest accepted integer-cent value |
| previousPrice | number, optional | Prior accepted live price; absent on first accepted event |
| updatedAt | number | Epoch milliseconds parsed from event timestamp |

Entries are immutable. Lookup must distinguish own keys from prototype properties; use a safe dictionary representation/access pattern. Product ID is the stable key, independent of content ID, page or criteria. Fallback is not duplicated into the live map.

### Event transitions

| Condition | Result | Reference/feedback effect |
| --- | --- | --- |
| Invalid event | Ignore | Exact root preserved, no notification |
| No entry | Accept event | One new entry; a mounted display compares with fallback |
| timestamp <= current updatedAt | Ignore, including conflicting equal timestamp | Exact root preserved, no notification or cue |
| Newer and price changed | Accept; previousPrice = old price | Replace root/map/affected entry only; matching mounted boundaries show direction |
| Newer and price unchanged | Accept; previousPrice = old price | Update freshness for that entry; no direction cue |

Disconnected/reconnecting status never clears prices or changes ordering. Fresh session creates an empty dictionary; old callback generations cannot write to it.

## PriceState and actions

- `prices`: read-only record of LivePriceEntry keyed by product ID, initially empty.
- `connectionStatus`: existing ConnectionStatus union, initially disconnected.
- Event action accepts unknown input and implements transitions above.
- Status action accepts a supported status and returns identical state for an equal status; price map is retained for every status change.
- No QueryClient, repository or routing object is available to store actions. No persistence middleware.

Product selectors return an existing entry reference or undefined; status selector returns a string. Returning a newly allocated projection is prohibited unless equality explicitly prevents unrelated changes. Root store subscriptions are allowed for non-React test instrumentation, never in the feed/card/list.

## Connection lifecycle

| Trigger | Adapter behavior | Explore behavior |
| --- | --- | --- |
| Binding setup | Connect attempts immediately | Guarded price/status listeners registered first; synchronize getStatus |
| Initial success | connected; event interval starts | Badge connected; accept updates |
| Initial failure | reconnecting; bounded retries | Retain fallback/live prices, disable retry |
| Simulated drop | disconnected then reconnecting | Reflect latest status, retain entries |
| Retry succeeds | connected | Resume updates with existing timestamp ordering |
| Three retry failures | disconnected; no timers remain | Enable manual retry; no automatic UI loop |
| Manual retry while disconnected | Immediate attempt then bounded retries on failure | Guard active binding and current client status |
| Binding cleanup | disconnect stops interval/reconnect timers | Invalidate generation, unsubscribe both listeners, disconnect |
| Owner cleanup | dispose irreversibly clears adapter resources | Idempotent terminal disposal; no new publication |

Default retry deadlines after a drop are +1s, +3s, +7s. Default event interval is 2s while connected. Tests may configure shorter deterministic timings. Event/status callbacks after release do nothing even if a test client invokes a captured listener.

## Feedback model

Local revision, direction (up/down/none), and one cancellable expiry timer. On the first changed event while mounted, compare live price to fallback; after that compare accepted prior/current values. Expire after 1000ms of receipt time, never event timestamp age. Newer equal-price events preserve any active cue until its original expiry without restarting its timer and create no cue when inactive, rapid changes replace the timer, and unmount cancels/invalidates expiry. Mounting a display with a cached live entry establishes the baseline without replaying historical feedback. Changes in product identity establish a new baseline. Feedback never writes the store or Query cache.
