# Contracts: Search Controls, URL, and Feed Integration

## Public Search boundary

Export through `src/features/search/index.ts`:

- `SearchCriteria`: readonly query string and category (`Category | null`), structurally assignable to public ExploreCriteria.
- `useSearchCriteria()`: URL-derived criteria, visible draft, draft-change/category-select/clear-search/clear-filters handlers, and an input ref for reset focus. Browser-specific navigation stays in this hook and its focused draft helper.
- `SearchControls`: controlled draft/category props, change/clear handlers and input ref. Reuse shared Input/Button; native select has a visible label and All plus five category options. No repository/cache imports.
- `SearchEmptyState`: readable no-matches status and onClearFilters action; owns no criteria or feed data.

Concrete interface names may be refined in tasks without changing behavior or ownership. Props/events are explicitly typed. URL parsing accepts a read-only get-capable parameter boundary and returns validated criteria. Serialization clones all parameters and retains the current local path/hash.

## Public Explore boundary extension

ExploreFeed retains repository, session coordinator, and optional criteria props. Add `emptyState?: ReactNode` as a presentation slot, rendered only after a successful empty result. Absent slot preserves the general empty message. Errors must not render it.

App selects the filtered slot when query or category is active and wires Search's clear handler. Features do not import each other's internals. Query preparation, keys, cancellation and result rendering stay inside Explore; no public QueryClient helper is necessary.

## Stable test identities and accessibility

| Element | data-testid | Observable contract |
| --- | --- | --- |
| Controls group | `search-controls` | Labeled search/filter region above feed. |
| Search input | `search-input` | Visible associated label; draft visible immediately. |
| Search clear | `search-clear` | Accessible name Clear search; native disabled when nothing can be cleared. |
| Category select | `search-category` | Visible associated label; category value or empty for All. |
| Category options | `search-category-all`, `search-category-{category}` | Stable category identity without indexes. |
| Filtered empty region | `search-empty` | role=status with no-match text. |
| Clear filters action | `search-clear-filters` | Accessible name Clear filters; resets UI/URL in one activation. |
| Preparation/loading region | Existing `feed-loading` | Accessible status while preparation or first request is pending. |

Interactive controls require explicit cursor-pointer; disabled controls use overriding cursor-not-allowed and native disabled behavior. Preserve entity-based content/product identities. Focus stays in input while typing/loading. Empty-state Clear filters focuses the persistent input with focus({ preventScroll: true }); URL changes do not force scrolling.

## URL mutation contract

- Owned parameters: q/category. Whitespace-only q and null category are absent, never empty assignments.
- Read first owned values; collapse their duplicates. Unsupported category maps to All and is removed. Preserve unrelated parameters, pathname and fragment.
- Internal writes use Next router.replace with scroll:false. Compare canonical hrefs to avoid normalization loops; never push history per keystroke.
- Debounce is 300 ms. Category selection uses last committed q immediately, preserving draft/deadline. Timer completion uses newest category intent.
- Navigation metadata distinguishes own acknowledgements from external navigation. Later edits survive earlier own acknowledgements. History/reset/unmount invalidate pending generations.
- URL criteria are the only committed source. Equivalent matching keys do not reset pagination even if displayed q capitalization changes.

## Query preparation contract

Before a new criteria observer mounts, cancel its exact key with revert:false and retain only pages[0]/pageParams[0]. Do not manufacture absent data. Preserve retained entity references and optimistic fields. Generation and per-entry token checks prevent stale readiness or writes after disposal. Every observed criteria transition invalidates the prior ready token; returning to A during B preparation cannot reuse the first A entry's readiness.

Changed criteria start cursor:null, limit:20; unchanged normalized criteria preserve pagination. Keep abort propagation, post-await checking, revision protection, current-key idle resumption, duplicate request guards and ID deduplication. No cached continuation may appear during A→B→A before GC timers run.

## Test harness boundary

The navigation driver supplies useSearchParams/usePathname/useRouter behavior, records href/options, delays own acknowledgements, and dispatches history changes. Race tests must not acknowledge every write synchronously. Use scriptedRepository for ignored-cancellation initial/continuation outcomes. Separate navigation suites from pure parser/control suites and clean listeners, fake timers, observers and QueryClients per test.
