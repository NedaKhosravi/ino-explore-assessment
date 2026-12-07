# Data Model: Virtualized Explore Feed

No domain, repository, cursor, PriceUpdate, URL parameter, or persistent schema changes.

## Existing entities and identity

- `FeedRow`: immutable content and product references projected from Query pages. First-seen deduplicated order defines global indexes; content ID defines identity.
- Desktop local index is floor(globalIndex / 2), column is globalIndex modulo 2. Mobile local index equals global index, column zero. Indexes are measurement coordinates, never React/test identity.
- Query owns flags/counts and reconciliation; price store owns accepted per-product values/order. Neither is copied into layout state.

## Presentation contracts

| Entity | Fields | Validation/lifetime |
| --- | --- | --- |
| Layout scope | normalized criteria key, width, column count 1 or 2, generation | Per rendered feed. Criteria or width change invalidates incompatible measurements and queued corrections. |
| Geometry | positive viewport height/list width, finite document origin, measurement-ready flag | Browser-only after matching initial render; invalid/missing geometry selects fallback. Zero origin is valid. |
| Measured item | content ID, column/local/global index, finite nonnegative start, positive height | Content ID key; width-specific measurement; gap applied exactly once. |
| Rendering range | ordinary measured IDs plus zero/one pinned ID | Unique IDs sorted by global index; subset of current rows; no obsolete criteria IDs. |
| Column extent | finite nonnegative total height | Feed extent is max active totals, independent of which cards are mounted. |
| Anchor | content ID, prior viewport top, geometry generation, user-scroll revision | At most one active anchor and correction per committed layout; invalidated on criteria/viewport/user-scroll transitions. No application correction frame is queued. |
| Focus transfer | target content ID, forward/backward edge, request generation | One pending transfer; complete in layout or cancel safely if target disappears. |
| Action failure feedback | readonly error flags keyed by content ID/action | New session-scoped vanilla Zustand store. Stable boolean selector per key; no counts/entities/pending duplication. |

## Layout transitions

1. Server/first client: readable sequential fallback, virtualizer observation disabled.
2. Mounted with usable measured geometry: configure one/two sequences and activate windowing; preserve surviving keyed wrappers.
3. Window scroll: calculate visible ranges, union buffer/focus, update anchor snapshot. Do not write Query/price/URL state.
4. Dynamic measurement: capture anchor revision, update measured sizes, commit positions, apply at most one coordinated correction, refresh baseline. Ignore stale/disposed work.
5. Append: retain ID measurements and parity membership, extend total extent, mount newly intersecting items; keep sentinel below full extent.
6. Criteria change: cancel transfer/correction work and reset measurement scope; show correct current data and a clamped valid range without explicit scroll reset.
7. Width/breakpoint change: invalidate widths/heights, recompute parity/mobile geometry, restore valid focus target where possible; no duplicate responsive trees.
8. Unmount: release hooks, observers, listeners and frames; disposal tokens block obsolete callbacks. Card unmount does not dispose session state.

## Action feedback transitions

- Permitted action acquisition: existing lock acquired once, clear only this key's prior error. Offline or repeated guarded activation changes nothing.
- Pending card unmount/remount: lock and transaction continue; new hook reads the same pending lock and failure flag.
- Success: reconcile authoritative Query fields, ensure this key has no error, release once. Other action feedback/references remain unchanged.
- Failure: restore only affected Query fields, record this key's failure, release once even if no card is mounted. Returning card exposes existing actionable retry.
- Session disposal: clear feedback and reject future writes; no listeners remain. Store methods and coordinator cleanup must be idempotent and safe under the existing session lifecycle.

## No-op and reference rules

Unchanged failure writes preserve store root; another key's update preserves selected booleans. Geometry never rewrites FeedRows or product objects. Price updates never change Query pages or geometry subscriptions. A real dimension change may trigger measurement, but price presentation continues reserving layout space so an ordinary price event does not invalidate feed geometry.

## Implementation representation

Generation is represented by criteria-key component lifetime, width and scroll snapshots, plus active-effect cleanup guards; it is not duplicated as a global counter. Geometry also records hydration readiness. The anchor uses one layout effect after React batches measurements, avoiding an extra application timer/frame. Both preserve the invalidation and cleanup rules above.
