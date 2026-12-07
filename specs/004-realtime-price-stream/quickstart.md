# Quickstart and Validation: Feature 04

This guide defines expected implementation validation. New test files, controls and live UI described here are planned; no Feature 04 implementation/render evidence is claimed yet.

## Prerequisites and commands

Use the existing Node requirement (^20.19.0 or >=22.12.0) and npm lockfile. No credentials, external service, or manual environment configuration is needed. From the repository root:

```powershell
npm ci
npm run dev
npm run typecheck
npm run lint
npm run test
npm run build
npm run start
```

Stop dev before production build/start. Run build to completion before a standalone typecheck when generated Next types need regeneration; running those concurrently can race generated type files. The existing pre-push hook still requires a successful build.

After the planned suites exist, focused verification is:

```powershell
npx vitest run tests/unit/explore/price-store.test.ts tests/unit/explore/price-stream-binding.test.ts tests/unit/explore/price-feedback.test.tsx tests/unit/explore/live-price-status.test.tsx
npx vitest run tests/integration/realtime-prices.test.tsx tests/integration/price-render-isolation.test.tsx tests/integration/price-lifecycle.test.tsx
```

## Scenario 1 — Matching price and isolation

Use a controlled client and existing Query fixture under Strict Mode. Show A twice and B elsewhere; settle initial queries/effects, then record real FeedList/FeedItem/ProductCard/ProductPrice counts, B entry, cache root/page/content/product references, and feed request count. Deliver a newer changed A event inside act. Both A prices update immediately; every card/item/list and B price render delta stays zero. All unrelated references and request counts stay unchanged. Advance feedback timers separately, then test status-only transitions with zero price/card/item/list deltas. Include a positive control that detects a deliberate parent render so counter instrumentation is trustworthy.

Record the actual per-boundary table, identities, test commands, Strict Mode context and checked revision in docs/performance/price-render-isolation.md after implementation. Do not substitute media-only counters or fabricated expected values for measured evidence.

## Scenario 2 — Fallback, ordering and direction

Before any event, every card displays its existing cents-formatted USD fallback. Inject a first changed price, another newer reversal, a same-price newer event, duplicates, a conflicting equal-timestamp event and an older event. Verify first-accepted timestamp ordering and no notifications/references changed for ignored events. Check zero cents, malformed events, unsafe/fractional values and invalid ISO timestamps through the store boundary; mock emitPrice rejects invalid payloads before delivery, so invalid-store cases need a controlled driver/direct action.

Verify up/down text, expiry exactly 1000ms after receipt, timer replacement, no direction for equal values, no historical flash when a cached product remounts, and no timer after unmount. Confirm repeated product instances share the price without sharing local feedback timers.

## Scenario 3 — Recovery, exhaustion and manual retry

In tests createMockPriceStream supports connectionOutcomes, retryDelaysMs, intervalMs; controls expose simulateDisconnect, setConnectionOutcomes, emitPrice and listenerCount. These controls belong to test/app composition and must not be imported by UI. Supply explicit outcomes: the mock defaults to success after configured outcomes are exhausted.

Connect successfully, save a live price, then set three failing outcomes and simulateDisconnect. Assert reconnecting with retained prices; default attempts occur at +1s, +3s and +7s. All fail, leaving disconnected and no recovery timer. Supply success and activate Retry once; connection resumes without a feed request or cleared values. Repeat Retry while recovery is pending and assert no overlapping cycle. Also cover an initial failed connect followed by automatic recovery, and a drop that recovers before exhaustion.

There is no production debugging panel in scope. Use deterministic integration tests for disconnection controls; use the normal app for periodic price/status presentation review.

## Scenario 4 — Lifecycle and session independence

Assert one price and one status registration after Strict Mode settles. Change search/category, load pages, and remove/remount cards without registration churn or stream restarts. Unmount while connected, while reconnecting, and while feedback is pending: zero owned listeners/timers must remain. Invoke captured unsubscribed callbacks to prove state cannot change after release. Mount a fresh session with reset timestamps and verify its first event is accepted; two simultaneous providers must remain independent.

Update existing app injected-session fixtures and preserve all existing search/interaction suites. Interleave a price update with Like success and Save rollback; both state owners retain their values and unrelated references.

## Scenario 5 — Browser accessibility and layout

At 320px and 1280px, inspect the header/status/retry and cards without horizontal scrolling. Tab to Retry when disconnected, activate with keyboard, and verify visible focus and accurate disabled behavior during recovery. Confirm meaningful status text/announcements, direction feedback without color dependence, reserved cue/header space, and reduced-motion behavior. Inspect actual browser layout for shifts; jsdom assertions alone cannot prove visual layout. Record browser/manual checks only when performed. Playwright remains optional and is not assumed installed.

## Required delivery record

Record typecheck, lint, test and production-build commands and actual outcomes; line counts and prohibited-construct checks for changed source; real render/reference evidence; browser checks and any unperformed checks; limitations, memoization decisions and AI assistance in README/docs. Keep PROJECT_MAP.md current. Before each commit review changed/new/staged files and pass mandatory checks; no gate is waived by documentation-only scope.

## Planning baseline

Specification committed as `6ba8558` on feat/realtime-price-stream. Before that commit, npm run typecheck and npm run lint passed; npm run test passed 22 suites / 148 tests. This baseline predates Feature 04 source work and does not establish its acceptance. Planning-phase checks are reported separately in the completion message; implementation evidence is pending.
