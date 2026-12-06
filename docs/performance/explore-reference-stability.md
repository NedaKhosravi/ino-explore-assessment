# Explore rendering and reference evidence

Feature 02 was checked on 2026-12-06. These measurements cover Explore interactions;
application live-price updates remain a later milestone.

## Render instrumentation

`tests/integration/explore-stability.test.tsx` instruments the un-memoized
ContentMedia child inside each FeedItem. Initial Strict Mode rendering and feed
refetching finish before the baseline is captured. Because this child renders
whenever its parent article renders, its deltas reveal the FeedItem boundary
without adding production instrumentation or test-only props.

With all 36 articles loaded, Like optimism, authoritative Like success, Save
optimism and Save failure/rollback produce these asserted results:

| Boundary | Render delta |
| --- | ---: |
| Affected article | 8 (four entity transitions, doubled by development Strict Mode) |
| Each of the 35 unrelated articles | 0 |

The test asserts exact identity for the untouched second page, unaffected content,
the first page's product map and the affected item's creator. Unit cache tests also
assert pageParams identity and no-op updates returning the original data.
Only selected action fields are patched/restored; a failed action cannot erase an
independent success. Both completion orders, both action types and cross-item
concurrency are exercised in interaction tests.

## Identity decisions

- FeedItem uses React.memo because immutable Query updates replace its parent
  pages container while most item props stay identical. It receives individual
  stable content/product/repository/coordinator props, never a feed-wide result
  object or freshly allocated dependency object.
- createFeedProjection uses a session-owned WeakMap keyed by immutable Content
  snapshots to retain linked-product arrays when product references are unchanged.
  Its useMemo recalculates only when Query data changes. It owns no server values
  independently of Query; old keys can be collected.
- The committed query key is memoized to keep the current-criteria idle-resumption
  subscription stable. Action subscription callbacks are stable only across the
  same coordinator/action key. The load callback is stable for its observer effect.
  These are lifecycle/identity boundaries, not speculative computational savings.
- ProductCard, ProductPrice and shared primitives have no blanket memoization.
  ProductPrice is already a separate child accepting product ID and fallback cents;
  later it alone will subscribe to the normalized live-price entry.

## Race protection and trade-offs

A session coordinator holds action locks, revision numbers and abortable waiters,
not entity values. New reads wait for pending actions; responses captured across a
revision change are discarded/reissued. Cancellation uses revert:false so cancelling
a read cannot restore an older snapshot over another action's confirmed fields.
Cancelled active initial/refetch queries resume once at final unlock. Cancelled
continuations retain the same cursor and an explicit manual path. Inactive criteria
do not restart. Automatic retries are disabled; toggles require explicit retry.

The trade-off is that new pages can wait for independent pending mutations. This
is acceptable for 36 posts and avoids an entity overlay journal. Loaded articles
and independent actions remain usable. Projection/cache scans are linear over this
small catalog; no virtualization is needed. Images load lazily with fixed intrinsic
dimensions and accessible failure fallbacks. Next Image uses unoptimized mode for
the fixture hosts, so no remote-host setup or image optimizer service is required.

## Browser checks

Headless Chrome against the production build was exercised through CDP at
320x900 and 1280x900. The actual screenshots were visually inspected by Codex;
this was not independent human review. Document scroll widths were 305px and
1265px (scrollbars account for the difference), with one and two feed columns.
All authored button targets measured at least 44px high, and keyboard focus had a
visible 2px outline. Keyboard Save, initial Retry, action Retry and terminal
Load more completed; both Retry paths focused the feed and terminal loading
focused the end status. The browser reported zero uncaught runtime exceptions.

One-shot browser-only Object.freeze boundary injections forced a feed failure and
a mutation failure before mock commit, without production debug globals/code or
dependency changes. The repeatable committed RTL tests use injected repositories
and controlled promises instead; the temporary CDP harness is not a shipped E2E suite.

Computed foreground/background colors give these WCAG contrast ratios:
body 13.26:1, muted text on white 6.35:1, In stock 6.88:1, Low stock 6.35:1 and
Out of stock 6.16:1. Stock meanings also have readable text. External fixture media
can still fail; fallback behavior is tested independently of network availability.

No live event render-isolation, production timing benchmark, screen-reader audit,
Playwright suite, or clean-clone validation is claimed here.

## Feature 03 regression evidence

The 36-article Strict Mode test was rerun after adding the criteria-entry gate.
The fixture now explicitly loads page two after page-zero preparation; assertions
remain 8 renders for the affected article and 0 for each of the 35 unrelated
articles across optimism/success/rollback. All untouched reference assertions pass.

`tests/integration/explore-criteria.test.tsx` additionally verifies page-zero
identity across cache trimming, no 36-item cached continuation frame at entry,
rapid A to B to A during held preparation, equivalent-key pagination retention, and
both Like/Save failures on discarded pages without recreating them or erasing an
independent page-zero success. A pending preparation disposed before completion
mounts no query and creates no absent cache data.

The search draft's cancellation/restoration callbacks use useCallback to preserve
the popstate subscription identity through typing; no new memoized cards or
server-state stores were added. Input drafts remain local; Query owns the cache.
