# Public data service contracts

Design contract only: signatures below are to be implemented under `src/data/`. Domain fields are defined in [data-model.md](../data-model.md). Public consumers import types from `@/data`; only composition/tests import concrete factories and controls from `@/data/mock`.

## ExploreRepository

```ts
interface ExploreFeedRequest {
  readonly cursor?: string | null;
  readonly limit?: number;
  readonly query?: string;
  readonly category?: string | null;
  readonly signal?: AbortSignal;
}
interface ExploreFeedPage {
  readonly items: readonly Content[];
  readonly products: Readonly<Record<string, Product>>;
  readonly nextCursor: string | null;
}
interface LikeResult {
  readonly contentId: string;
  readonly isLiked: boolean;
  readonly likeCount: number;
}
interface SaveResult {
  readonly contentId: string;
  readonly isSaved: boolean;
  readonly saveCount: number;
}
interface ExploreRepository {
  getExploreFeed(request: ExploreFeedRequest): Promise<ExploreFeedPage>;
  toggleLike(contentId: string): Promise<LikeResult>;
  toggleSave(contentId: string): Promise<SaveResult>;
}
```

- Normalize query with trim and lowercase; category null/undefined/empty means all, other strings match category identifiers exactly. Search uses substring OR across caption, creator name, linked product titles; category combines using AND. Resolve all linked products for each returned post.
- Default limit 20; integers 1–100 only. Sort publication descending then ID ascending. Filter before pagination. No missing/duplicate IDs on traversal of unchanged criteria; terminal cursor null. Clients must stop at null rather than request it as a new page.
- Mock cursors use a versioned URI-encoded JSON payload validated from unknown input: query/category and next offset. Invalid encoding/schema/version, mismatched criteria, negative/unsafe/out-of-range offsets reject with validation. Cursor consumers never decode it. Limit may change between calls.
- A read captures immutable data at invocation, then awaits its reserved latency. Already-aborted signals reject immediately as cancelled; abort while pending clears delay and abort registration. Successful/error settlement also removes registrations. New requests never change another request's criteria or output. Consumers still guard obsolete responses through query keys.
- Unknown content IDs reject as not_found before applying any toggle. Calls for the same item/action queue in invocation order. Read the latest state at commit time, atomically replace selected fields, and return selected authoritative fields only. Other actions/items remain independent. Failure changes no data and releases the queue.
- Promise failures use `DataError` codes from the data model. Synchronous input validation is surfaced as a rejected operation promise. No successful result is returned on cancellation/failure.

## PriceStreamClient

```ts
type ConnectionStatus = "connected" | "disconnected" | "reconnecting";
type Unsubscribe = () => void;
interface PriceStreamClient {
  getStatus(): ConnectionStatus;
  subscribePrice(listener: (event: PriceUpdateEvent) => void): Unsubscribe;
  subscribeStatus(listener: (status: ConnectionStatus) => void): Unsubscribe;
  connect(): void;
  disconnect(): void;
  retry(): void;
  dispose(): void;
}
```

- Construction is inert, status disconnected. Subscriptions register only; status callbacks report transitions, with no automatic initial callback. Consumers can call getStatus after registration. Connect performs an immediate controlled attempt and is idempotent while connected/reconnecting.
- One client shares one producer across all listeners. Unsubscribe removes only its registration and is idempotent; the owner must dispose at final unmount, including when no listeners remain. Unsubscribed listeners are skipped even if removed during an emission dispatch.
- Default interval 2000 ms; no immediate price on connect. Rotate products by stable ID order. Per-product successive visits alternate seed +100 and max(0, seed -100) minor units. A fixed UTC epoch plus globally increasing event sequence supplies canonical timestamps.
- Unexpected loss stops emission, notifies disconnected, then reconnecting. Retry delays are sequential 1000, 2000, 4000 ms (attempts at elapsed 1, 3, 7 seconds if all fail). Successful reconnect resets the attempt budget and starts exactly one producer. Last failed retry leaves disconnected with no timer. Connect after exhaustion and retry both start a fresh immediate attempt and bounded cycle.
- Intentional disconnect cancels recovery/delivery, reports disconnected and retains listeners. Retry/connect explicitly resumes. These calls are idempotent where already satisfied. Reconnect starts a new interval and preserves event sequence; it never edits repository prices or consumer state.
- Dispose is terminal and idempotent: no final callbacks, clear listeners/timers, invalidate scheduled work. getStatus returns disconnected; subsequent connect/retry/disconnect have no effect, subscriptions return a no-op unsubscribe. Use a fresh instance to restart.
- Price validation rejects unknown IDs, unsafe/negative prices and noncanonical timestamps before any delivery. Explicit mock injection requires connected status; invalid injection throws validation without notifying listeners. Equal/older valid events may pass through for downstream ordering tests; default sequence state is unaffected.
- Later consumers accept only strictly newer timestamps per product. Equal timestamps preserve the first accepted event even if price differs. No automatic clearing on disconnect.

## Mock-only factory and controls

`createMockDataServices(options?)` returns `{ repository, priceStream, controls, dispose }`. Dispose cancels all pending repository work and disposes the stream. Factories start no timers. A stream-only factory may share the same catalog; all mutable state remains instance-scoped.

| Control/options | Exact behavior |
| --- | --- |
| `latencyMs` / `setLatency(ms)` | Default 300 ms for reads and mutations. Nonnegative finite integer; changes affect subsequent invocations only. |
| `setLatencySequence(delays)` | FIFO override, consumed per valid invocation across operations. After exhaustion use default latency. Captured at invocation; queued mutation delay starts when its turn starts. |
| `failNext({ operation, contentId? })` | Fail next matching valid invocation once, after its reserved delay, with simulated_failure. Operation is feed, like, or save; contentId applies only to mutations. |
| `failOnCall({ operation, call, contentId? })` | Positive nth matching valid invocation since reset; matching ordinal is reserved synchronously. If the requested ordinal has already been reserved since the last reset (including an in-flight call), registration does not throw or affect that call: the rule remains inactive until the next reset, when counters rewind and it becomes eligible at its configured ordinal. Matching counts are scoped by operation and, when supplied, contentId. A rule is consumed once per reset cycle. Multiple rules matching a call produce one failure. Invalid/already-aborted calls consume no fault/latency slots; later-aborted valid reads do consume theirs. |
| `setConnectionOutcomes(outcomes)` | Replace FIFO outcomes for future initial/retry connection attempts; true succeeds, false fails, exhausted list defaults to success. |
| `simulateDisconnect()` | Unexpected loss only while connected, enters automatic recovery; repeated calls while recovering have no effect. |
| `emitPrice(event)` | Validate and synchronously deliver an explicitly supplied event while connected, independent of default generator sequence. |
| `intervalMs`, `retryDelaysMs` | Options default to 2000 and [1000,2000,4000]; interval positive integer, delays exactly three nonnegative integers. Override timing, retain bounded attempts. |
| `reset()` | Invalidate generation, reject pending/queued repository calls as cancelled, clear pending delay work and stream timers, restore seed state/counters, rewind configured fault/latency/connection sequences, reset event sequence, report disconnected to active status listeners if changed. Existing registrations remain; explicit connect starts again. No stale callback may modify reset state. |

Runtime-added controls become the configured plan rewound on reset; setters replace their relevant plan, while failure-rule additions append rules. Reset does not revive a disposed bundle; after dispose, mock controls reject validation and a fresh factory is required. All outstanding promises settle on reset/dispose, including queued operations whose delays have not started.

Example deterministic review: set latency to 100 ms; failNext like for content-001; invoke Like(content-001) and Save(content-001); after 100 ms Like rejects unchanged while Save succeeds. For recovery, connect successfully, set connection outcomes [false,false,false,true], simulateDisconnect, advance 1/2/4 seconds to exhaustion, then retry to connect on the remaining true outcome. Product/item IDs used in documentation must match final seed IDs.

Mock controls are not part of replaceable consumer contracts. Contract acceptance tests use an injected driver for these controls; an independent scripted implementation verifies consumer substitutability without re-exporting mock classes.
