# Research: Feature 04

All planning unknowns are resolved. Research completed 2026-12-07 from repository code, installed dependency declarations/Next guides, official documentation, and a read-only research agent requested by the planning skill.

## Session-scoped store and selectors

**Decision**: Create a vanilla Zustand store for each app-owned Explore session; pass stable store/client handles through context. Select one product entry in ProductPrice and one primitive status in LivePriceStatus.

**Rationale**: Fresh visits must accept reset mock timestamp sequences. The installed zustand/vanilla.d.ts exports createStore/StoreApi and react.d.ts exports useStore(api, selector), supporting scoped stores without new dependencies. Unchanged entry references produce unchanged selected snapshots. Official [useStore documentation](https://zustand.docs.pmnd.rs/reference/hooks/use-store.html) documents this vanilla-store selector interface.

**Alternatives considered**: A mutable module singleton retains old ordering; whole-map selectors render unrelated prices; passing values through cards renders ancestors; Query price patches violate state ownership. A permanently empty read-only fallback for standalone cards is safe because it never stores live session state.

## Reversible effect binding and terminal disposal

**Decision**: App retains effect-owned session creation. Explore binding subscribes before connect; cleanup guards callbacks, removes both registrations and disconnects. The app session alone terminally disposes the client. Never retry as a reaction to disconnected status.

**Rationale**: subscribeStatus emits no initial snapshot; connect may synchronously notify. dispose is irreversible whereas disconnect is reversible. The real mock owns event/recovery timers and idempotent connect; an extra UI recovery loop would defeat exhaustion. [React effect documentation](https://react.dev/reference/react/useEffect) explains cleanup before replacement/unmount, and [Strict Mode documentation](https://react.dev/reference/react/StrictMode) describes extra development effect replay. The research-agent review independently identified these same lifecycle traps.

**Alternatives considered**: Per-card streams multiply timers; dispose in the provider cleanup breaks replay; connect before listener registration misses transitions; an automatic disconnected effect retries forever. Deferring final disposal is unnecessary because the existing app effect recreates its session on replay.

## Preserve transport and ordering semantics

**Decision**: Retain PriceUpdateEvent with ISO timestamp strings and integer-cent prices; validate unknown input in a feature-local pure helper and convert to epoch milliseconds. First accepted value at a timestamp wins. Newer equal-price events update freshness only.

**Rationale**: src/data/types.ts and mock/price-events.ts already define the wire conventions. The mock validator is an internal implementation and cannot become a feature import. Valid events for hidden products remain useful; a loaded-page catalog cannot be the validation authority. Safe own-key dictionary access prevents prototype-name IDs from corrupting entries.

**Alternatives considered**: Change the transport timestamp type (unnecessary contract break); accept equal-timestamp replacements (ambiguous order); order by arrival only (stale overwrite); compare generated timestamps with current wall time (mock timestamps start in January 2026).

## Header and Next composition

**Decision**: Keep the server page/main and URL Suspense composition, pass static heading content as a ReactNode slot, and compose live header status inside the client session provider. All stream side effects run after commit.

**Rationale**: The existing header is outside ExploreClient, while header and prices need the same session store. The installed guide node_modules/next/dist/docs/app/getting-started/server-and-client-components.md assigns state/effects to client components and supports passing server-rendered content into client composition. No nonserializable service handle crosses the server/client boundary.

**Alternatives considered**: A portal into the server header adds DOM coupling; moving live state above the route creates a longer lifetime; duplicating a second status store loses ownership clarity; making the full page client-only is unnecessary.

## Evidence and feedback

**Decision**: Use local receipt-time 1-second feedback, suppress cached-value mount flashes, and instrument real rendering boundaries in tests. Take settled baselines, measure price events, expiry and status transitions separately, and assert Query identities/request counts.

**Rationale**: Existing explore-stability tests count a ContentMedia probe; that proves unrelated media stability but cannot prove zero renders at every requested boundary. Strict Mode makes absolute development render counts unsuitable as production counts. Reserved cue space and a textual equivalent support accessible feedback without shifting layout.

**Alternatives considered**: DOM-only assertions miss hidden render work; mocking cards loses real integration evidence; blanket memoization hides subscription errors; timestamp-age feedback is incorrect with deterministic event clocks. No new memoization is justified before measurements.
