# Feature Specification: 03 — Debounced Search, Category Filter, Stale Response Prevention, and URL Query Sync

**Feature Branch**: `feat/search-and-url-sync`

**Created**: 2026-12-06

**Status**: Implemented — acceptance verified

**Input**: Find Explore content through debounced search and category filtering, keep results trustworthy during rapid changes, and share or restore criteria through the URL.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Find relevant discoveries (Priority: P1)

As a visitor, I can search and select a category above the feed to find relevant content without submitting each keystroke.

**Why this priority**: Narrowing discovery is the feature's primary value.

**Independent Test**: Search each supported field separately, combine search with a category, and verify matching content with controlled timing.

**Acceptance Scenarios**:

1. **Given** Explore is open, **When** I enter a substring of a caption, creator display name, or linked product title, **Then** matching content appears regardless of letter case or surrounding search whitespace.
2. **Given** I type with less than 300 ms between edits, **When** I pause, **Then** no search is committed before 300 ms after the final edit and only the final draft is committed.
3. **Given** committed search text, **When** I select Fashion, Beauty, Home, Electronics, or Fitness, **Then** selection takes effect immediately and results satisfy both constraints; All removes only the category constraint.
4. **Given** active search and category, **When** I activate the search clear button, **Then** search clears immediately while category remains selected.
5. **Given** widths of 320px and 1280px, **When** I operate controls above the feed by keyboard or touch, **Then** they remain labeled, visibly focused, and usable without horizontal page scrolling.

### User Story 2 - Trust results through rapid changes (Priority: P1)

As a visitor, I see only discoveries belonging to my committed criteria, even when older searches finish late or I have loaded multiple pages.

**Why this priority**: Obsolete results undermine confidence in the selected filters.

**Independent Test**: Hold initial and continuation responses, change criteria, and resolve older successes and failures after the newest results, including a source that ignores cancellation.

**Acceptance Scenarios**:

1. **Given** multiple loaded pages, **When** committed search or category changes, **Then** browsing restarts at the first page of up to 20 matching items and no old continuation is appended.
2. **Given** a pending older search or page, **When** new criteria commit and the older response later succeeds or fails, **Then** current results and status remain associated with the newest criteria and cancellation shows no error.
3. **Given** delayed results, **When** I continue editing, **Then** controls remain usable, loading is announced, focus stays in the active control, and different result sets are never mixed.
4. **Given** loaded current results and a failed continuation, **When** I retry, **Then** loaded discoveries remain usable and the failed page is recovered without duplicates. Initial failures offer Retry for current criteria.

### User Story 3 - Share, restore, and reset filters (Priority: P1)

As a visitor, I can open a filtered link, navigate browser history, and recover from no matches with one action.

**Why this priority**: Shareable and recoverable searches make discovery predictable across visits.

**Independent Test**: Open and reload a filtered URL, navigate existing history entries, and clear a deliberately empty result set.

**Acceptance Scenarios**:

1. **Given** `?q=studio&category=home`, **When** I open or reload Explore, **Then** controls reflect those criteria and the first feed request uses them without a typing delay or preceding unfiltered request.
2. **Given** active criteria, **When** I change or clear them, **Then** `q` and `category` reflect committed values without a full reload or forced scroll jump; empty values disappear and unrelated parameters remain.
3. **Given** an uncommitted draft, **When** Back or Forward restores another Explore URL, **Then** controls and results reflect that URL immediately and the old draft cannot later overwrite it.
4. **Given** no matching content, **When** I activate Clear filters, **Then** both controls reset, `q` and `category` disappear, pending drafts are cancelled, and the unfiltered first page is shown; focus returns to the search input with `focus({ preventScroll: true })`.

### Edge Cases

- Blank or whitespace-only search means no search constraint. URL encoding round-trips spaces, Unicode, and reserved characters without changing search meaning.
- Missing/empty category means All. Unsupported categories fall back to All and are removed from the URL; valid search and unrelated parameters survive. For repeated `q` or `category`, the first value wins; normalization removes duplicates.
- A category change during a pending draft uses the last committed search immediately; the draft later commits with the latest category. Clear search, Clear filters, and history navigation invalidate pending drafts so discarded text cannot reappear.
- Search may match one linked product while category matches another on the same content item. Every linked product remains visible; filtering selects content rather than trimming its products.
- Reapplying equivalent normalized criteria does not restart pagination or issue a redundant criteria-change request. A changed criterion starts at page one even when revisiting a previously paginated criterion.
- Empty results differ from request failures. Filtered emptiness offers Clear filters; unfiltered emptiness uses the existing general empty state without promising that clearing will produce content.
- Obsolete initial/continuation successes and failures, unmount, and development lifecycle replay cannot restore discarded criteria, append old pages, or leave delayed URL writes behind.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Provide a labeled search input with an accessible clear button and a labeled category control including All and the five existing categories, above Explore. Preserve readable mobile layout, keyboard access, visible focus, touch targets, and accurate selected/disabled states.
- **FR-002**: Search MUST use case-insensitive substring matching across caption, creator display name, and linked product titles, ignoring surrounding whitespace. Category MUST match any linked product; search and category combine with AND at content level. Preserve existing ordering and all linked products.
- **FR-003**: Typing MUST update the visible draft immediately and request URL replacement only after 300 ms without edits; accepted URL criteria and the subsequent feed request are verified as separate steps. Category changes, explicit clears, direct URL loading, and history restoration MUST take effect without that delay. Equivalent normalized criteria MUST NOT create redundant transitions.
- **FR-004**: The URL MUST be canonical for committed criteria using `q` and `category`. Initialize controls and the first request from it, synchronize both on Back/Forward, remove empty parameters, preserve unrelated parameters, and round-trip encoded values. Ordinary filter edits replace the current history entry without reloading or forcing scroll; they do not create an entry per edit.
- **FR-005**: Pending draft commits MUST be discarded on history navigation, clear search, Clear filters, or unmount. Category changes MUST preserve the pending draft and combine its eventual commit with the newest category without restoring an older selection.
- **FR-006**: Each changed committed criterion MUST begin with the first page requesting up to 20 items, discard prior continuation position, prevent duplicate in-flight page loads, and deduplicate content IDs. Previously loaded pages MUST NOT be mixed into new results, including when revisiting cached criteria.
- **FR-007**: Obsolete reads MUST receive cancellation, and late responses MUST remain unable to replace current results, errors, or loading status even if cancellation is ignored. Cancellation MUST NOT appear as a request failure; existing optimistic Like/Save protections MUST remain effective across filter changes.
- **FR-008**: Expose accessible loading, initial-error/retry, filtered-empty, and end-of-results states. Filtered emptiness MUST offer one-click Clear filters resetting both controls and URL immediately. Continuation errors MUST preserve usable current content and retry only the failed continuation.
- **FR-009**: During transitions, controls MUST remain mounted and usable, typing MUST retain focus, and loading space MUST be reserved to avoid collapsing the results region. Do not label obsolete content as current matches or programmatically scroll on criteria changes.
- **FR-010**: Automated unit/integration verification MUST cover all three searchable fields, matching normalization, each category and All, combined criteria, debounce timing, immediate clears, empty recovery, pagination reset, direct URLs/reload, Back/Forward, URL encoding/cleanup, and pending-draft navigation races. Controlled responses MUST prove stale initial/continuation successes and failures cannot replace newer results even when cancellation is ignored; verify cancellation delivery and lifecycle cleanup separately.

### Key Entities *(include if feature involves data)*

- **Search draft**: Text visible while typing; becomes committed after the quiet period unless discarded.
- **Committed criteria**: Search text and optional category represented by the URL and determining current results.
- **Category**: Existing fashion, beauty, home, electronics, or fitness value; All represents no constraint.
- **Matching content and feed page**: Existing content with resolved creator and linked products, ordered and paginated under one criteria pair; no new domain entity is required.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: All controlled caption, creator-name, and product-title searches return exactly the expected content; every category and combined-filter case excludes all nonmatching content.
- **SC-002**: A rapid typing burst commits zero intermediate searches and exactly one final URL replacement request (`router.replace`) at the 300 ms debounce deadline after the last edit; URL acceptance and subsequent feed fetching are verified as distinct steps; explicit resets and category selection require no typing delay.
- **SC-003**: Across all tested out-of-order sequences, zero obsolete items, errors, or continuation pages appear as current results. Every changed criterion starts on its first page with no duplicate content IDs.
- **SC-004**: Every tested direct link, reload, and existing Back/Forward entry restores matching controls and results; no delayed draft overrides navigation and no filter edit causes a full reload or forced scroll jump.
- **SC-005**: A visitor can recover from any filtered empty result in one Clear filters activation, leaving no active search/category parameters and restoring the unfiltered first page.
- **SC-006**: At 320px and 1280px widths, controls and status feedback remain usable without horizontal page scrolling; every control is keyboard-operable with visible focus, and typing retains focus through loading transitions.

## Assumptions

- [AGENTS.md](../../AGENTS.md) and [constitution v1.0.0](../../.specify/memory/constitution.md) remain authoritative. No architecture, accessibility, state ownership, or verification rules are relaxed.
- Depends on [feature 01](../001-data-layer-and-mock-api/spec.md) and [feature 02](../002-explore-feed-and-ui/spec.md). Existing [repository contract](../../src/data/contracts/explore-repository.ts), [domain categories](../../src/data/types.ts), and [Explore public boundary](../../src/features/explore/index.ts) already support criteria and remain the integration basis; UI code must not import seeds or transport internals.
- Mandated planning constraints: search belongs in `src/features/search/`, reuses the existing Input primitive, and integrates through app composition and public Explore contracts. Next.js URL parameters own committed criteria; TanStack Query owns feed/cache lifecycle and propagates AbortSignal cancellation. Drafts remain local; no duplicate URL/server state enters Zustand. Existing per-product price boundaries and independent optimistic mutations remain intact.
- Every source file introduced or changed for this feature stays under 200 physical lines, with zero explicit `any` and zero `eslint-disable` comments. Interactive controls require stable `data-testid` values, explicit `cursor-pointer`, and overriding `cursor-not-allowed` plus disabled behavior when disabled. Preserve entity-based feed/product test identities and Strict Mode safe cleanup.
- Planning/tasks MUST retain deterministic Vitest/React Testing Library coverage with fake timers and controllable responses; typecheck, lint, and tests are required before commits, and production build before delivery. Implementation verification is recorded in quickstart.md; the specification defines the acceptance contract.
- No autocomplete, relevance ranking, fuzzy matching, new categories, saved searches, new interaction policy, or live-price stream implementation is included. History restoration applies to existing entries; ordinary filter edits intentionally replace rather than add entries.

## UI polish amendment (2026-12-07)
Polish the existing Explore experience without changing state ownership, stable test IDs, cache behavior, or render isolation. Use SVG actions, centered empty results, sticky glass search with inline clear and keyboard category pills, compact live status and semantic price cues. Product IDs remain in props/test IDs rather than visible copy, per the explicit UI polish request (overrides the earlier visible-ID requirement). Keep native category and disabled retry contracts accessible for compatibility. Video previews must have a styled play overlay and native controls.
