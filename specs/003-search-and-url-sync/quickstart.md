# Quickstart and Validation: Search and URL Sync

## Status and prerequisites

Feature 03 is implemented. The scenarios below describe its acceptance coverage; actual outcomes are recorded at the end. Use Node ^20.19.0 or >=22.12.0 and npm; no service credentials. See [plan.md](plan.md), [data-model.md](data-model.md), and [contracts](contracts/search-and-feed.md).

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

## Automated validation scenarios

Run focused suites and then all required checks:

```powershell
npm run test -- tests/unit/search tests/integration/search-and-url-sync.test.tsx tests/integration/search-races.test.tsx
npm run test -- tests/integration/explore-feed.test.tsx tests/integration/explore-interactions.test.tsx tests/integration/app.test.tsx
```

1. Type a burst with fake timers; at 299 ms assert no replacement/new criteria request, at 300 ms one final router.replace request, followed separately by URL acknowledgement and matching feed fetching. Select category during the draft; acknowledgement must preserve text and its original deadline.
2. Verify each search field, every category/All, case/whitespace, AND semantics, and all linked products remaining visible. Use deliberately distinct fixture matches.
3. Mount on a filtered URL; the first request must contain matching q/category and cursor:null. Remount to simulate reload. Test Unicode/reserved characters, invalid/duplicate/empty values, and unrelated parameters/hash.
4. Delay URL acknowledgements. Edits after a replacement request must survive its acknowledgement. Navigate history before timer expiry, including equal-criteria entries; advancing timers must produce no obsolete write.
5. Load multiple pages for A, switch to B, immediately return to A without GC timers. Assert no render exposes old continuation pages, first request uses cursor:null, and preparation retains page0/entity references.
6. Hold old initial/continuation requests; commit new criteria; settle obsolete successes/failures after current results. Verify abort delivery and zero obsolete items/errors. Test ignored abort separately from cancellation-aware sources.
7. Start Like/Save, change filters, and settle actions in both orders. Verify retained optimistic fields, authoritative success, field-only rollback, no revival of trimmed pages, and current-key idle resumption.
8. Activate Clear filters on filtered emptiness; verify blank input, All, removed owned params, cancelled pending work, input focus, and unfiltered page0. Test actual errors separately from empty results.
9. Verify Strict Mode/unmount cleanup for debounce, popstate, preparation, observers, and late feedback. Preserve existing interaction/render/reference suites.

## Browser inspection

At 320px and 1280px, inspect labels, touch targets, wrapping, focus and no horizontal page overflow. At a scrolled position, change criteria and verify no forced jump or collapsing loading region. Check keyboard clear/select/retry and status feedback. Clear filters must use focus({ preventScroll: true }); assert focus returns to the input without changing scroll.

Use a direct filtered production URL, reload, and existing history entries to check real Next navigation. Ordinary replacements intentionally create no per-filter Back entries; establish separate entries through navigation. Exercise rapid category/search/clear sequences with delayed responses. jsdom cannot establish actual history/scroll behavior or production Suspense correctness.

## Delivery evidence requirements

- Candidate commit, commands, exit results, actual suite/test counts, and browser observations.
- Source line/prohibited-construct scans, stable IDs and accurate disabled behavior.
- First-page revisit, ignored-cancellation, pending mutation, and unchanged-reference results; any remaining limitations.
- README updates for URL behavior, debounce, state ownership, failure controls, and truthful AI/human review notes. Playwright remains optional and is not claimed as performed.

## Actual baseline evidence

Before specification commit `8678aad` on `feat/search-and-url-sync`: npm run typecheck passed; npm run lint passed; npm run test passed (15 files / 118 tests). After generating planning documents, npm run build also passed against the unchanged application at that commit, compiling and prerendering both routes successfully. These results predate search implementation; the separate implementation results follow below.

## Feature 03 implementation evidence

Final verification date: 2026-12-07 (Asia/Tehran).

Candidate: implementation working tree based on task commit `6fe9a16`, on
`feat/search-and-url-sync`. No dependencies or lockfile changes were needed.
The approved I1/U1/U2 edits are reflected in spec, plan, tasks and supporting
contracts: the timer requests URL replacement at its deadline; accepted URL
criteria and fetching follow separately; every popstate restores the draft;
Clear filters calls focus with preventScroll:true.

| Check | Actual result |
| --- | --- |
| npm run typecheck | Passed |
| npm run lint | Passed, zero warnings |
| npm run test | Passed, 22 files / 148 tests |
| npm run build | Passed, both routes prerendered; URL consumer under Suspense |
| Source hygiene | Every src TS/TSX file below 200 physical lines; lint enforces no explicit any types or suppression comments |
| Existing render/reference regression | Affected article delta 8; all 35 unrelated articles delta 0; unchanged page/entity/product/creator references retained |
| Criteria preparation | No cached continuation frame on entry/revisit; page-zero references retained; disposed preparation creates no data/observer |

New suites contain 30 additional tests. Parser, draft and control tests plus
search/URL, navigation, response-race and criteria/mutation suites cover all
three stories. New tests were observed failing before the corresponding new
behavior was implemented; existing protections were retained when already green.
Race tests separately assert AbortSignal delivery and ignored-cancellation
protection. The delayed navigation driver distinguishes replacement requests
from accepted URLs. No unfiltered request precedes direct filtered entry.

Production Chrome was driven through a temporary CDP harness against port 3001.
At 1280x900 and 320x500, direct filtered URLs/reload, category changes, debounce,
real Back/Forward, identical-criteria history restoration, and rapid edits/clear
passed. There was no horizontal overflow and zero uncaught runtime exceptions.
All three authored search controls measured 44px high. Keyboard Tab reached the
category control with focus-visible and a 2px outline. Codex visually inspected
both viewport screenshots; these were not independently reviewed by a human.

For the explicit browser reset assertion, scrollY was 160 before Clear filters,
160 immediately after focusing the input with preventScroll:true, and 160 after
unfiltered results appeared. A scrolled category change likewise retained 160.
The reset retained unrelated `keep=a` and the fragment, removed q/category, and
left the persistent input focused. Screenshots/harness were temporary validation
artifacts, not a shipped Playwright suite.

No new runtime memoization was added except stable draft cancellation/restoration
callbacks needed by the popstate subscription. React 19 Input accepts a typed ref
for focus restoration. Navigation revisions are represented by ordered pending
destinations; popstate clears intent and invalidates the timer generation. Query
preparation readiness is scoped to an entry token and a live effect closure.

Known limits: mocked media depends on external hosts; no Playwright suite,
screen-reader audit, clean-clone validation, durable search state beyond URL,
or application live-price integration is claimed. The installed build emits the
host's pre-existing TLS environment warning; this feature does not configure it.
No independent human code/visual review was performed.
