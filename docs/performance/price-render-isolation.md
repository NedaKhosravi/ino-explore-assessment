# Live price render and lifecycle evidence

Recorded on 2026-12-07 against the Feature 04 working tree based on `31d53c4`,
on `feat/realtime-price-stream`. The commit containing this implementation and
record captures the tested candidate; no final merged-main or clean-clone result
is claimed.

## Reproducible measurements

```sh
npx vitest run tests/integration/price-render-isolation.test.tsx --reporter=verbose
npx vitest run tests/integration/price-lifecycle.test.tsx tests/integration/realtime-prices.test.tsx
npx vitest run tests/unit/explore/price-feedback.test.tsx tests/unit/explore/price-store.test.ts
```

The render test executes real FeedList, FeedItem, ProductCard, ProductPrice and
LivePriceStatus functions through test-only wrappers; the FeedItem wrapper retains
its memo boundary. A positive control deliberately renders the parent and proves
the list counter detects it. Production source has no render instrumentation.
Baseline counts are taken after Strict Mode replay and Query entry preparation.
A occurs in two visible feed items; B and all other rendered boundaries remain
available for comparison. Each phase is measured separately.

| Boundary | Changed A event | A cue expiry | Status-only transition |
| --- | ---: | ---: | ---: |
| Each mounted A price display | 3 | 2 | 0 |
| B and every unrelated price display | 0 | 0 | 0 |
| Every ProductCard | 0 | 0 | 0 |
| Every FeedItem | 0 | 0 | 0 |
| FeedList | 0 | 0 | 0 |
| LivePriceStatus | 0 | 0 | 2 |

These are development Strict Mode function-render deltas, not production commit
counts or a timing benchmark. A's three event renders include its local derived
feedback adjustment; unrelated boundaries remain at zero. No new card/list memo,
custom comparison, virtualization, or speculative formatter cache was required.

The same test asserts the exact Query root survives delivery, its pages/content/
product references are retained, B's live entry retains identity, status changes
retain the whole price map, and there are zero additional repository reads.
Store tests additionally verify exact-root/zero-notification rejection of invalid,
duplicate, conflicting equal-timestamp and older events; newer equal-price events
advance freshness. Raw root-store notifications on accepted updates are allowed;
atomic selected snapshots prevent unrelated React renders.

## Ownership and cleanup

App effects own fresh mock services, coordinator and vanilla price store; only
the shared Explore provider binds the stream. It registers one price and one
status listener before connecting, so synchronous status notifications are seen.
Provider cleanup guards callbacks, removes both registrations and disconnects;
app ownership alone terminally disposes the client. This supports effect replay.

Real-adapter fake-time tests verify retries at +1/+3/+7 seconds, exhaustion with
no automatic restart, manual recovery, retained prices and resumed newer updates.
Unsubscription and producer/reconnect/feedback timer counts reach zero on unmount,
including while reconnecting. Captured obsolete callbacks cannot change released
state. Browse tests retain one shared client/two registrations through 20+16
pagination, changed criteria and empty results. App tests accept reset timestamps
in a fresh session; simultaneous providers are independent.

Price store actions cannot reach Query or routing. Like success and Save rollback
interleaved with price events retain the latest live value and independent action
fields. Existing interaction/search concurrency and race suites remain enabled.

## Cue behavior and memoization

ProductPrice selects only its immutable product entry; LivePriceStatus selects a
primitive status. A permanently empty read-only fallback snapshot supports cards
rendered outside a live provider without creating mutable global session state.
Context carries stable handles, never the current map/status. Its useMemo has one
specific purpose: preserve context identity across composing parent renders.
Existing FeedItem memoization still protects Query projection identity.

Feedback state/timers belong to each price boundary. New numeric changes restart
a receipt-time 1000ms timer; a same-price event at 500ms leaves the active cue and
its original deadline intact. At 999ms it remains visible; at 1000ms it expires.
An unchanged event after expiry creates no cue; cached-value mount does not replay
history. Rapid reversals and identity/unmount cleanup are covered. ISO event time
is used only for ordering, never to calculate wall-clock feedback expiry.

## Production browser checks

Headless Chrome/CDP served the production build on localhost:3104 at widths 320px
and 1280px. Codex inspected header and product screenshots at both widths. Normal
periodic delivery changed the first product from $68.00 to $69.00 without changing
its card top/height; reserved cue height stayed 16px. No horizontal overflow was
reported, button targets measured at least 44px, and reduced-motion emulation was
enabled. Feedback uses text/arrows with no motion animation or color dependence.

A temporary browser-only script-response substitution supplied four failed
connection outcomes followed by success to the existing mock factory. It reached
disconnected after bounded recovery, then Tab focused Retry with a visible 2px
outline and Enter reconnected; Retry became disabled. The on-disk application was
unchanged, with no debugging globals/panel added. The committed automated tests
provide repeatable failure/disconnection controls. Chrome reported zero uncaught
runtime exceptions. A first harness attempt counted media IDs as articles; a
second omitted Enter text input. Those harness issues were corrected before the
successful checks; no application change was needed.

No dedicated Playwright suite, screen-reader audit, independent human review,
production timing benchmark or clean-clone verification was performed.
