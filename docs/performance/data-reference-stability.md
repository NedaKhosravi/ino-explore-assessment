# Data reference stability evidence

Recorded 2026-12-06 for the data-adapter implementation. Reproduce with:

```sh
npm run test -- tests/unit/data/mutations.test.ts tests/integration/data-services.test.ts
```

| Scenario | Instrumentation and verified result |
| --- | --- |
| One Like succeeds in a loaded 20-item page, followed by a stream event | `composed mock services` integration case compares item identities: all 19 untouched items retain reference identity. Product-001 retains its object reference and seed price 6800 while the emitted live price is 6900. |
| Like fails for one item while Save succeeds and another item's Like succeeds | Mutation case compares all 34 untouched records in the 36-item state by identity; creator identity is preserved on the changed item. Failed action fields remain unchanged. |
| Concurrent successful Like and Save | Both selected state/count pairs survive; the saved flag is not overwritten by the Like response or vice versa. |
| A read resolves after a controlled state replacement | Lifecycle case retains the exact original immutable snapshot object while a newer request completes first with its own criteria. |

The repository replaces only affected content records. Existing snapshots remain
frozen, while later reads expose authoritative state. Live events use a separate
channel and never rewrite the catalog or repository. Result envelopes may be new;
unchanged domain entities retain references, enabling later Query structural sharing.

No React.memo, useMemo or useCallback is introduced in data code. Catalog scans
are linear over 36 posts/30 products; indexing or blanket memoization would add
complexity without a measured need. Runtime freezing enforces immutable response
contracts at this scale. A future larger catalog should reassess scan/allocation
costs rather than infer performance from these small fixtures.

These are object-reference assertions, not render-count measurements. No price
store/display is connected yet. Later integration must record render-count or
Profiler evidence showing only displays of the changed product update, including
multiple instances, with unchanged store entries and separate connection status
subscriptions. Current tests make no claim about those future UI boundaries.
