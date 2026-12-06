# Design decisions

**Date**: 2026-12-06. Sources: repository specification, constitution, package.json, TypeScript/ESLint/Vitest configuration, and current provider. This is repository-based design research; no external API/version assumptions or new dependencies are needed.

## Fixed catalog and criteria-bound pagination

- **Decision**: Sort the fixed content catalog by publication descending, then ID ascending using ordinal string comparison. Filter before slicing. Encode a versioned opaque JSON cursor containing normalized criteria and next offset; validate decoded input as `unknown`. Default page size 20, maximum 100.
- **Rationale**: With 36 fixed records and no insert/delete operations, offsets are deterministic across interaction changes. Cursor criteria prevent accidental cross-filter reuse. Search normalization is trim plus lowercase; categories match exact stable identifiers.
- **Alternatives considered**: Keyset cursors help growing catalogs but add unnecessary complexity here; unbound numeric offsets silently permit mixed criteria. A real repository may use a different opaque cursor representation while keeping public behavior.

## Immutable responses and isolated mock state

- **Decision**: Use per-instance maps and deeply frozen domain records. Return readonly arrays and immutable entity references; replace only changed content records. Resolve creators/products from stable maps. Use fixtures with fixed UTC dates and local deterministic counters.
- **Rationale**: Prevent consumer mutation without cloning every unchanged entity; leave Query structural sharing effective. No global mutable singleton or random seed generation.
- **Alternatives considered**: Cloning all results is safe but creates unnecessary identities; exposing mutable maps permits cross-consumer corruption. Runtime freezing enforces more than readonly types alone.

## Controlled asynchronous operations

- **Decision**: Reserve latency/failure instructions synchronously at invocation, maintain abort-aware delay cleanup, and use generation tokens for reset/disposal. Capture read snapshots at invocation and resolve them after configured latency. Provide a FIFO latency plan so older requests can complete later.
- **Rationale**: Failure assignment cannot depend on nondeterministic completion order. Captured snapshots make stale-response tests reproducible. A reset rejects outstanding operations as cancellation, clears timers/abort registrations/queues, preserves stream listener registrations in disconnected state, restores seeds, and rewinds controls/counters. Final disposal clears stream listeners too.
- **Alternatives considered**: Random failures cannot reproduce races; completion-time fault selection changes which call fails. Cancellation alone cannot protect future UI caches when a substitute transport ignores the signal.

## Independent mutation queues

- **Decision**: Serialize by content ID and action. Reserve controls at invocation; latency begins when the queued action starts. On success, read the latest item and replace only the chosen flag/count. Release queue entries after either success or failure.
- **Rationale**: A failed Like cannot undo a successful Save; queue rejection cannot poison later calls. Unchanged entity identities survive.
- **Alternatives considered**: Whole-feed snapshots erase independent changes; a global queue delays unrelated actions. Optimistic patches remain the later Query consumer's responsibility.

## Shared stream session with explicit ownership

- **Decision**: Use a factory-created, initially idle event-emitter adapter, one event timer per client and one retry timer at most. Subscribe registers listeners only; the future application owner subscribes then calls connect. Unsubscribe affects that listener; disconnect stops delivery/retries; dispose permanently clears the client. A fresh factory instance serves the next mount lifecycle.
- **Rationale**: Resource ownership is explicit and independent of product cards. Generation checks prevent queued callbacks from reviving a disposed session. No work starts in module evaluation or render.
- **Alternatives considered**: A stream per card duplicates timers; import-time singletons leak across tests/server requests. A real socket is unnecessary for offline deterministic behavior.

## Retry and event policy

- **Decision**: Default emission every 2 seconds, round-robin products, alternating +100/-100 minor-unit changes around seed price (clamped at zero). Use a fixed UTC epoch plus sequence milliseconds for strictly increasing timestamps. Unexpected loss retries after successive delays of 1, 2, and 4 seconds; no jitter. Manual disconnect suppresses retries. Equal/older events are deliberately injectable; later price storage ignores them.
- **Rationale**: Controlled time can prove every transition. Fixed logical event time reproduces runs without relying on wall-clock time; future real streams can supply backend timestamps under the same ordering contract.
- **Alternatives considered**: Random products/backoff require seeded randomness without improving acceptance coverage. Filtering duplicates inside the mock would prevent testing downstream ordering.

## Scope and dependencies

- **Decision**: Reuse the installed strict TypeScript and Vitest tooling. Add no packages, UI, stores, sockets, or backend routes in this milestone. Keep runnable adapters behind separate mock entry points; use type-only public exports for consumers.
- **Rationale**: All required behavior is available with plain contracts, maps, promises, timers, and AbortSignal. Later integrations retain Query/URL/Zustand ownership and mandatory render evidence.
- **Alternatives considered**: Wiring unused providers/stores now adds lifecycle behavior without a user flow. Current dependency versions are taken from the repository, not inferred from external release information.

All design unknowns are resolved; no scope clarification or constitution exception is required.
