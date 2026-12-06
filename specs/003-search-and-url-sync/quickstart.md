# Quickstart and Validation: Search and URL Sync

## Status and prerequisites

This feature is planned, not implemented. Search behavior and new test files below are future acceptance checks. Use Node ^20.19.0 or >=22.12.0 and npm; no service credentials. See [plan.md](plan.md), [data-model.md](data-model.md), and [contracts](contracts/search-and-feed.md).

## Existing app and baseline checks

From the repository root:

```powershell
npm ci
npm run dev
```

Open the URL printed by Next. For verification:

```powershell
npm run typecheck
npm run lint
npm run test
npm run build
```

After building, `npm start` serves production. Do not run dev and build concurrently against the same .next directory. npm ci activates Husky; do not bypass the pre-push build hook.

## Planned automated scenarios

After implementation, run focused suites and then all required checks:

```powershell
npm run test -- tests/unit/search tests/integration/search-and-url-sync.test.tsx tests/integration/search-races.test.tsx
npm run test -- tests/integration/explore-feed.test.tsx tests/integration/explore-interactions.test.tsx tests/integration/app.test.tsx
```

1. Type a burst with fake timers; at 299 ms assert no replacement/new criteria request, at 300 ms one final commit. Select category during the draft; acknowledgement must preserve text and its original deadline.
2. Verify each search field, every category/All, case/whitespace, AND semantics, and all linked products remaining visible. Use deliberately distinct fixture matches.
3. Mount on a filtered URL; the first request must contain matching q/category and cursor:null. Remount to simulate reload. Test Unicode/reserved characters, invalid/duplicate/empty values, and unrelated parameters/hash.
4. Delay URL acknowledgements. Edits after a replacement request must survive its acknowledgement. Navigate history before timer expiry, including equal-criteria entries; advancing timers must produce no obsolete write.
5. Load multiple pages for A, switch to B, immediately return to A without GC timers. Assert no render exposes old continuation pages, first request uses cursor:null, and preparation retains page0/entity references.
6. Hold old initial/continuation requests; commit new criteria; settle obsolete successes/failures after current results. Verify abort delivery and zero obsolete items/errors. Test ignored abort separately from cancellation-aware sources.
7. Start Like/Save, change filters, and settle actions in both orders. Verify retained optimistic fields, authoritative success, field-only rollback, no revival of trimmed pages, and current-key idle resumption.
8. Activate Clear filters on filtered emptiness; verify blank input, All, removed owned params, cancelled pending work, input focus, and unfiltered page0. Test actual errors separately from empty results.
9. Verify Strict Mode/unmount cleanup for debounce, popstate, preparation, observers, and late feedback. Preserve existing interaction/render/reference suites.

## Planned browser inspection

At 320px and 1280px, inspect labels, touch targets, wrapping, focus and no horizontal page overflow. At a scrolled position, change criteria and verify no forced jump or collapsing loading region. Check keyboard clear/select/retry and status feedback.

Use a direct filtered production URL, reload, and existing history entries to check real Next navigation. Ordinary replacements intentionally create no per-filter Back entries; establish separate entries through navigation. Exercise rapid category/search/clear sequences with delayed responses. jsdom cannot establish actual history/scroll behavior or production Suspense correctness.

## Evidence to record at implementation delivery

- Candidate commit, commands, exit results, actual suite/test counts, and browser observations.
- Source line/prohibited-construct scans, stable IDs and accurate disabled behavior.
- First-page revisit, ignored-cancellation, pending mutation, and unchanged-reference results; any remaining limitations.
- README updates for URL behavior, debounce, state ownership, failure controls, and truthful AI/human review notes. Playwright remains optional and is not claimed as performed.

## Actual baseline evidence

Before specification commit `8678aad` on `feat/search-and-url-sync`: npm run typecheck passed; npm run lint passed; npm run test passed (15 files / 118 tests). After generating planning documents, npm run build also passed against the unchanged application at that commit, compiling and prerendering both routes successfully. These results predate search implementation. No feature-specific search tests or browser verification have run; the future URL-aware Suspense composition still requires its own build verification.
