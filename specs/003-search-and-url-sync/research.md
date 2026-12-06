# Research: Search and URL Sync

**Date**: 2026-12-06. All planning decisions resolved; no dependency changes.

## 1. URL reads and production rendering

**Decision**: Derive committed criteria through useSearchParams in a client hook below Suspense. Parse before mounting any feed; keep static headings outside the boundary.

**Rationale**: The installed Next 16.5 guide requires this boundary for static builds; development can conceal its absence. Default-empty criteria would launch an unwanted unfiltered first request.

**Alternatives considered**: Server searchParams changes the current static/client mock composition. Local or Zustand committed criteria would duplicate URL ownership.

**Evidence**: Installed `node_modules/next/dist/docs/app/api-reference/functions/use-search-params.md`; [official useSearchParams](https://nextjs.org/docs/app/api-reference/functions/use-search-params).

## 2. URL replacement and navigation races

**Decision**: Use router.replace with scroll:false, preserving unrelated parameters/hash. Track own destinations/revisions separately from canonical criteria. Invalidate draft generations synchronously on popstate and resets; own acknowledgements must not reset newer input text.

**Rationale**: Replacement matches the requested history semantics. Distinguishing own category updates from browser navigation preserves a pending draft without letting it overwrite restored history. Refs contain request metadata, not committed filter state.

**Alternatives considered**: Push per edit floods history; resetting drafts on every URL change discards text after category acknowledgement; captured category closures restore stale selection. Supported native History integration is an alternative, but router.replace follows the requested navigation approach. Delayed navigation ordering needs deterministic and browser validation.

**Evidence**: Installed Next `app/api-reference/functions/use-router.md` and `app/getting-started/linking-and-navigating.md`; [official useRouter](https://nextjs.org/docs/app/api-reference/functions/use-router).

## 3. Existing matching semantics

**Decision**: Reuse the repository contract unchanged. Query matching trims/lowercases and tests substring inclusion in caption, creator name, and linked product titles. Category and query match independently at content level. Validate through public categories.

**Rationale**: `src/data/mock/explore-repository.ts` already implements these semantics, ordering, criteria-bound cursors, and signals. `src/features/explore/types.ts` supplies normalized keys. UI need not load seeds or refilter pages.

**Alternatives considered**: Client filtering searches only loaded content. Requiring both constraints to match one product changes the existing contract.

## 4. First-page-only criteria re-entry

**Decision**: Prepare the entering Query cache before mounting its observer: cancel that exact key with revert:false, trim pages/pageParams to their first elements, and publish readiness only for the current preparation generation. Preserve page0 and all its entity references/optimistic fields.

**Rationale**: Keys isolate criteria but retain previously cached continuation pages. A readiness gate prevents even transient exposure of those pages. Existing rollback restores matching fields at matching page/index/ID locations; discarded continuation snapshots must be tested as harmless.

**Alternatives considered**: Default infinite refetch can revisit all cached pages. gcTime:0 is timer-based, so immediate A→B→A may reattach before collection. Installed `query-core/src/removable.ts` schedules collection using a timeout. Whole-prefix reset/removal erases unrelated optimistic caches. Departing-key cleanup can trim earlier but adds cleanup mutation ordering; explicit target preparation is verifiable before display.

**Evidence**: [Official infinite-query guide](https://tanstack.com/query/latest/docs/framework/react/guides/infinite-queries) documents paired pages/pageParams first-page slicing. Installed Query source and existing feed-cache/action-transaction modules establish reference and rollback behavior.

## 5. Cancellation and mutation safety

**Decision**: Retain consumed AbortSignal, post-await abort checking, criteria-key isolation, revision checks, and coordinator idle resumption. Use exact-key cancellation with revert:false during preparation.

**Rationale**: Signals alone cannot stop an ignoring substitute source from finishing. Current use-explore-feed checks abortion after await and repeats reads when mutations invalidate captured revisions. Existing mutation cancellation deliberately preserves patches.

**Alternatives considered**: Component-wide latest-response counters duplicate key isolation. Full-snapshot rollback erases independent actions. Automatic invalidation on each settlement races pending actions.

**Evidence**: [Official cancellation guide](https://tanstack.com/query/latest/docs/framework/react/guides/query-cancellation), [QueryClient reference](https://tanstack.com/query/latest/docs/framework/react/reference/QueryClient), and existing Explore transaction/coordinator modules.

## 6. Verification and presentation

**Decision**: Reuse primitives and controlled repository helpers; add delayed Next navigation, fake-time debounce, cache revisit/mutation regressions, and browser layout/history checks. Extract feed results behind a public empty-state slot, with persistent search controls outside its lifecycle.

**Rationale**: Existing tests exercise ignored cancellation and optimistic reference stability. Router spies alone cannot demonstrate reconciliation; jsdom cannot prove layout, scrolling, or actual navigation ordering.

**Alternatives considered**: New dependencies and blanket memoization add scope without evidence. Playwright remains optional; browser checks are needed for claims beyond jsdom. No live-price behavior is added.
