# Validation guide: Explore feed and UI

Status: implemented and verified on 2026-12-06. Baseline T001 passed typecheck/lint and 84 tests before implementation. The feature now passes 118 tests across 15 files; final typecheck/lint/build and source-hygiene results are recorded in README. Browser checks and render evidence are recorded in docs/performance/explore-reference-stability.md.

## Setup and commands

Use Node ^20.19.0 or >=22.12.0 and npm. From the repository root:

```powershell
npm ci
npm run dev
```

Open http://localhost:3000. No credentials or manual configuration are required. Installation activates Husky. To verify the implementation, run:

```powershell
npm run typecheck
npm run lint
npm run test
npm run build
npm run start
```

Stop the development server before starting production on the same port. Existing configured scripts are real; focused suites are named under the paths in plan.md. No Playwright/browser automation claim is made.

## Browse, inspect, continue

1. On a fresh session, observe loading skeletons and then 20 distinct content items. Inspect creator/caption/date/media and every linked product.
2. Check ID/title/brand/image/category/stock plus current price and USD. A 6800 minor-unit price must display $68.00 USD. Verify all three stock labels.
3. Scroll to continue, then repeat using keyboard Load more with automatic observation disabled by the test driver. Both paths finish at 36 distinct items and an end message. Overlap fixtures must not duplicate content.
4. At 320px and 1280px, inspect column layout, overflow, long text and failed-media fallback. Tab through actions/retries; verify visible focus, labels, 44px targets, readable contrast and disabled behavior.

## Failure and concurrency controls

Use an injected repository/session in RTL, not a UI import from mock internals. Existing mock controls support `setLatency(ms)`, `setLatencySequence([...])`, `failNext({ operation: 'feed' })`, and `failNext({ operation: 'like', contentId })` (similarly save). Configure controls before dispatch. A test-only scripted substitute can hold individual reads/toggles and ignore signals to prove race handling.

- Fail the initial read: error and Retry, then successful first page. Return no items: empty state.
- Fail continuation: preserve existing 20 items and working actions; retry the same cursor, then show all 36 once.
- Hold Like/Save: pressed flag/count changes before response; repeat same action in the same tick, and assert one request. Other actions stay enabled.
- Fail either action: exact prior flag/count returns; accessible action-specific error and retry work. Successful independent Like/Save survives in both completion orders.
- Capture a feed snapshot before a toggle, resolve it afterward, and verify it cannot overwrite confirmed fields. Start another read during pending actions, including a transport that ignores abort.
- Switch committed criteria while reads race: no obsolete items appear. Cancel an initial read waiting behind overlapping actions; after final unlock it must restart and complete rather than remain pending/idle. Cancelled continuation retains a working manual load path.

## Isolation and cleanup evidence

After initial Strict Mode mounting settles, instrument FeedItem render deltas for optimism, success and rollback. Unrelated-item delta must be zero; untouched item/page/product/creator references remain identical. Measured delta: 8 for the affected article under Strict Mode and zero for all 35 unrelated articles; reference/memoization evidence is in docs/performance/explore-reference-stability.md.

Unmount while observing, waiting on mutation idle, and reading. Assert observer disconnection, at most one active request per cursor (cancelled attempts may restart), abort-listener/waiter cleanup, no unhandled rejections, no feedback callbacks after unmount, and guard release even if mutation setup fails. Remount/Strict Mode replay must use a usable repository session.

Check every source component is <=199 physical lines including blank lines/comments; lint forbids explicit any and suppression comments. Record actual test/build outcomes and manual browser checks in README. See [UI/cache contracts](contracts/ui-and-cache.md) and [data model](data-model.md) for precise assertions. Live subscriptions, reconnect, per-product event render evidence and URL debounce/navigation remain later milestones.

## Recorded browser results

Production Chrome at 320x900 and 1280x900: one/two columns, no horizontal overflow, minimum authored button height 44px and visible 2px focus ring. Keyboard Save, initial Retry, action Retry and terminal Load more passed; retry focuses the feed and completion focuses the end status. Codex visually inspected both viewport screenshots. Failures were injected only through a temporary CDP harness at mock freeze boundaries; no debug API was added to the app. Committed RTL tests reproduce failures through repository fixtures. Zero uncaught browser runtime exceptions. No Playwright suite or independent human review is claimed.

Final verification: npm run typecheck, npm run lint, npm run test (118 tests across 15 files), and npm run build passed on 2026-12-06. Local documentation links, all source component physical-line limits, prohibited-construct checks and git diff --check also passed. All 38 feature tasks are verified; implementation changes remain uncommitted.
