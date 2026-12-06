# Data Model: Search and URL Sync

## Ownership and contracts

| Entity | Fields / representation | Owner and validation |
| --- | --- | --- |
| Committed criteria | `query: string`, `category: Category \| null` | Derived from URL; query trimmed; category validated against public categories. |
| Search draft | `draft: string` | Local input initialized from URL, preserving edits before commitment. |
| URL criteria | `q`, `category` | First duplicate wins; serialization removes duplicates/empty/invalid values and retains unrelated params/hash. |
| Draft lifecycle | Timer handle, monotonic generation, deadline | Local synchronization metadata, invalidated on edit/reset/navigation/disposal. |
| Navigation intent | Destination href, own-write revision, navigation generation, latest intended category | Local request metadata; never the source of displayed committed feed criteria. |
| Feed preparation | Normalized identity, entry token, effect generation, ready token | Explore lifecycle metadata; every observed transition invalidates old readiness, including rapid A→B→A. |
| Feed data | Existing `InfiniteData<ExploreFeedPage, string \| null>` | Query-owned pages/pageParams; entering criteria retains only page0 before observation. |

SearchCriteria is structurally compatible with ExploreCriteria. Content, Creator, Product, mutation results, and repository interfaces remain unchanged. Live prices stay outside this milestone.

## Normalization

- URL q is trimmed without lowercasing display text; matching/cache identity uses existing trim/lowercase normalization. Case-only edits may update display/URL without resetting equivalent feed criteria.
- category is exactly fashion, beauty, home, electronics, or fitness; missing/empty/unsupported values map to null/All.
- Parse first values. Normalize owned duplicates with set/delete; retain unrelated duplicated parameters.
- Equivalent normalized criteria keep the observer and loaded pages. Changed criteria, including returning to a previous key, start with page0.
- First-page cursor is null and limit is 20. Slice pages and pageParams together, preserve nested references, and do not recreate absent data.

## Transitions

| Trigger | Draft behavior | URL / feed behavior |
| --- | --- | --- |
| Initial URL / reload | Initialize directly from q | Parse before any query; prepare matching key; load page0 without debounce. |
| Text edit | Replace draft, cancel timer, schedule 300 ms | Existing committed feed stays until URL commitment. |
| Valid timer expiry | Verify current generation | Replace q using latest category intent; accepted URL triggers preparation. |
| Category selection | Preserve draft and original deadline | Replace category immediately using last committed q. |
| Own category acknowledgement | Preserve pending draft | Accepted URL criteria drive feed; do not restart timer. |
| Own search/clear acknowledgement | Preserve edits after request | Avoid restoring older text. |
| Clear search | Cancel pending work; set draft empty | Remove q, retain current/latest category intent. |
| Clear filters | Cancel draft/write intent; set empty | Remove owned parameters; prepare unfiltered page0; focus input with preventScroll:true. |
| External URL / Back / Forward | Cancel generation; restore URL q | Restore validated criteria immediately; popstate invalidates the timer and restores the draft from current URL even for unchanged criteria before rerender. |
| Criteria change | Input remains mounted | Detach old observer, prepare target key, mount only if preparation is current. |
| Late ignored-abort response | No draft effect | Abort/revision/key protections prevent stale publication. |
| Unmount / Strict Mode cleanup | Cancel timer, invalidate metadata, remove listener | Invalidate preparation; existing observer/session cleanup handles request lifecycle. |

## Optimistic invariants

Keep repository/coordinator alive across criteria changes. Active Like/Save operations settle independently of card mount; entering reads wait for coordinator idle. Trimming preserves retained optimistic fields. Rollback snapshots for discarded continuation items must neither recreate pages nor patch other identities. Existing field-scoped patch functions and unchanged entity references remain required; no search-owned entity store is introduced.

## Boundary validation

Only normalized criteria enter keys and requests. Build hrefs from the current local path/parameters/hash, never arbitrary user-entered destinations. Unknown URL values use documented defaults rather than errors. Cancellation is not user-visible failure; actual failures retain current-key Retry behavior.
