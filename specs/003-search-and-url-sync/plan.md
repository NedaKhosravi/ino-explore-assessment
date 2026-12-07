# Implementation Plan: 03 — Search and URL Sync

**Branch**: `feat/search-and-url-sync` | **Date**: 2026-12-06 | **Spec**: [spec.md](spec.md)

**Input**: `specs/003-search-and-url-sync/spec.md`

## Summary

Add accessible search/category controls above Explore. Keep committed criteria in the URL, drafts local, and pages/optimistic actions in TanStack Query. Debounce typing for 300 ms; category changes and clears replace the URL immediately. Reuse existing repository matching, criteria keys, cancellation, and mutation coordinator. Prepare each entering criteria cache before rendering its feed so revisiting filters cannot restore continuation pages.

## Technical Context

**Language/Version**: Existing strict TypeScript 5.9.3, React/React DOM 19.3.1, Next.js App Router 16.5.0 (lockfile); Node ^20.19.0 or >=22.12.0.

**Primary Dependencies**: TanStack Query 5.108.6, Tailwind CSS 4.3.5, existing shared Input/Button/Skeleton, and Next navigation hooks. Existing Zustand 5.1.0 receives no new state for this feature.

**Storage**: URL `q`/`category`, Query caches, and local draft/timer metadata. Existing mock repository session remains authoritative for mutations; no persistence or backend additions.

**Testing**: Vitest 4.1.12, React Testing Library, jsdom, fake timers, controlled repository promises, and a navigation harness with delayed URL acknowledgements. Existing baseline: 15 suites / 118 tests passed before spec commit.

**Target Platform**: Browser at 320px and 1280px reference widths, keyboard/touch/mouse; production build checks Next prerendering/Suspense integration.

**Project Type**: Existing layered frontend application.

**Performance Goals**: One URL replacement per completed typing burst; no request for intermediate drafts; zero obsolete-result publication; first-page-only criteria re-entry; retained active page/item references and independent price boundaries.

**Constraints**: All introduced/changed source files below 200 physical lines, zero explicit any types or lint suppression comments; stable test IDs, semantic controls, explicit pointer/disabled cursors, focus and ARIA. Stay within the assessment's existing 10-hour window.

**Scale/Scope**: Existing 36 content items, 30 products, 8 creators, five categories; search/filter/navigation only. No new domain data, fuzzy ranking, persistence, or application price stream.

## Constitution Check

*Pre-research: PASS. Post-design: PASS. No exceptions or unresolved clarifications.*

| Principle | Design and acceptance gate |
| --- | --- |
| I. Layering/contracts | App composes public Search and Explore exports; search imports public data category types and shared UI only. Explore owns its Query preparation; neither feature imports the other's internals. Mock selection stays in app. |
| II. Small, typed, accessible | Focused files below; strict types and narrow URL validation; labeled Input/select, native Button, stable IDs, keyboard/focus/cursor/disabled checks. Split helpers rather than compress code. |
| III. One state owner | URL owns committed criteria; Query owns pages and optimistic changes; local draft and navigation generations contain no duplicate canonical server/filter store; no Zustand additions. |
| IV. Isolation/lifecycle | Keep signal/revision protections, immutable first-page trim, existing FeedItem/price boundaries; no whole-feed rollback or price-map subscription. Clean timers, popstate listener, and preparation work under Strict Mode. |
| V. Verifiable delivery | Fake timers, deferred responses, navigation and cache-reference assertions; preserve existing suites. Review diffs and pass typecheck/lint/tests before each commit; production build and truthful evidence before delivery. |

## Project Structure

### Documentation (this feature)

```text
specs/003-search-and-url-sync/
  spec.md
  checklists/requirements.md
  plan.md
  research.md
  data-model.md
  contracts/search-and-feed.md
  quickstart.md
  tasks.md                     # Generated implementation tasks; work not started
```

### Source Code (repository root)

Paths below are implemented; verification evidence is recorded in quickstart.md.

```text
src/features/search/
  index.ts                     # Public controls, empty state and URL hook
  types.ts                     # Search criteria and controlled props
  search-params.ts             # Pure parser, normalization and URL serializer
  use-search-criteria.ts       # Next URL integration and navigation reconciliation
  use-search-draft.ts          # Draft, 300 ms debounce, generation and cleanup
  search-controls.tsx          # Existing Input/Button plus category select
  search-empty-state.tsx       # No matches and Clear filters action
src/app/
  page.tsx                     # Modify: Suspense around URL-aware client subtree
  explore-client.tsx           # Modify: stable session + public feature composition
src/features/explore/
  explore-feed.tsx             # Modify: criteria preparation gate and empty slot
  explore-feed-results.tsx     # Extract existing feed presentation/query consumer
  use-feed-criteria.ts         # Exact-target cancel/first-page trim readiness
  index.ts                     # Modify only for public prop types if needed
src/shared/ui/input.tsx         # Typed React 19 input ref for reset focus
src/data/                      # Existing public contracts/categories; no changes
 tests/unit/search/search-params.test.ts
 tests/unit/search/search-controls.test.tsx
 tests/unit/search/search-draft.test.tsx
 tests/integration/search-and-url-sync.test.tsx
 tests/integration/search-races.test.tsx
 tests/integration/explore-criteria.test.tsx    # Cached entry/optimistic regressions
 tests/integration/search-navigation.test.tsx   # URL acknowledgement/history regressions
 tests/integration/explore-feed.test.tsx       # Extend pagination regression cases
 tests/integration/explore-interactions.test.tsx # Extend filter/mutation races
 tests/integration/app.test.tsx               # Extend filtered entry and composition
 tests/helpers/navigation-driver.tsx
 tests/helpers/explore-driver.tsx             # Reuse controlled promises
```

**Structure Decision**: Keep routing in the search hook, reusable presentation in shared UI, session selection in app, and cache reset internals in Explore. [PROJECT_MAP.md](../../PROJECT_MAP.md) lists planned paths. Add further focused helpers only if needed for clarity or the line cap.

## Phase 0 — Research decisions

[research.md](research.md) records installed Next guides, verified official documentation, repository findings, alternatives, and race implications. No dependency upgrade is planned. The setup helper reports the feature directory name as BRANCH; `git branch --show-current` confirms the actual branch above and `.specify/feature.json` selects this feature.

## Phase 1 — Design and integration boundaries

### Composition and ownership

Wrap ExploreClient in Suspense with a stable, accessible loading fallback in page.tsx; keep the static heading outside. The URL-aware search hook runs before any feed mount and derives criteria directly from useSearchParams. Existing effect-owned repository/coordinator creation remains stable across URL changes and disposes only with its session. Search controls stay mounted above the gated feed so criteria changes never remount the input. No unfiltered query is launched before URL parsing.

SearchCriteria uses `{ query: string; category: Category | null }`; it is structurally compatible with public ExploreCriteria. App passes criteria and a filtered empty-state ReactNode to ExploreFeed. Explore displays this slot only after a successful zero-item response; unfiltered emptiness and request errors retain existing behavior. Search never reads Query cache or imports Explore internals.

### URL and draft transitions

Parse the first q/category values. Trim surrounding query whitespace; preserve query letter case in the input/URL, while existing feedKey lowercases it for matching identity. Validate category against public categories, without importing mock fixtures. Missing/blank/invalid category becomes null. Build hrefs by cloning all current parameters, replacing only q/category, collapsing their duplicates, omitting empty values and a bare question mark, and retaining pathname/hash.

Use router.replace(href, { scroll: false }); useSearchParams remains the source of accepted committed criteria. Normalize invalid/duplicate/empty values in an idempotent effect that compares target href before replacement. Normalization alone must not trigger a new criteria request or reset a draft. Do not copy criteria into Zustand or initialize them to empty then synchronize later.

Draft edits synchronously invalidate the previous timer and start one 300 ms timer. Timer closures carry a monotonically increasing draft generation, not a captured category. At the 300 ms deadline, request router.replace using the latest category intent; URL acknowledgement and the subsequent criteria-bound feed request are separate observable steps, not required to complete at that deadline. Category selection uses last committed search immediately, preserves draft and its original deadline, and records the intended category for a subsequent draft commit before navigation acknowledgement.

Track own replacement destinations in request order as transient navigation revision metadata; popstate clears that pending intent and invalidates the draft generation. Own category acknowledgements preserve newer draft text; search/clear acknowledgements cannot erase text typed after their request. External URL changes restore the URL query and cancel drafts. A cleaned-up popstate listener synchronously invalidates draft work and always restores the draft from the current browser URL, even when normalized criteria or serialized parameters are unchanged and React has not processed the history entry yet. Clears also invalidate pending own-write intent; Clear search retains category, Clear filters removes both. Ignore stale acknowledgement metadata after a navigation generation changes. Rely on Next for route navigation ordering; validate delayed acknowledgement/clear/history sequences with the harness and a real-browser smoke check before delivery. No effect writes from an obsolete generation.

### First-page preparation and stale-read safety

Keep existing key `['explore', 'feed', query.trim().toLowerCase(), categoryOrNull]`, cursor null, and page limit 20. A small Explore-owned wrapper gates its results child by normalized identity and an entry token. Every observed criteria transition invalidates readiness and advances that token, including A→B→A while B is still preparing. Use a conditional same-component render-state adjustment to record changed criteria before children render; do not mutate cache/refs or run effects during render. An earlier ready A token cannot authorize a later A entry. While unready, render loading instead of the prior results child; its unmount detaches the old observer and aborts obsolete reads. Controls remain outside this gate.

In an effect, cancel the exact entering key with revert:false, then immutably retain only the first cached page and first pageParam. Preserve the first page object, products, items, and all optimistic fields. Return the original cache object when already first-page-only. Do not create data for an absent cache. Check the effect generation and entry token before cache writes/readiness publication; obsolete preparation cannot mount a feed. Only then mount the query/results child; staleTime:0 requests page one. Initial entry uses the same preparation path. Readiness is per-entry lifecycle metadata, not another owner of criteria or server data.

Keep both pages and pageParams aligned; never use gcTime as the correctness mechanism, reset/remove all Explore caches, or write cache during render. Equivalent keys keep the mounted child and loaded pages. Changed keys, including A→B→A without advancing timers, cannot expose cached continuation pages even for one render.

Retain current signal propagation and post-await signal.throwIfAborted(), mutation-revision checks, waitForIdle, and current-key resumption. A source ignoring cancellation cannot publish obsolete reads. Preserve per-item/action locks and field-scoped reconcile/rollback. A pending action survives feed detachment at session scope; prepared reads wait until it settles. If a rollback snapshot points at a trimmed-away page, it must not recreate it or alter another item. Add regression evidence for that case and retained-page optimistic fields.

### Presentation, lifecycle, and identity

Use existing Input and Button with native labeled category select and readable All option. Disable the search clear button only when there is no draft or committed search to clear; native disabled behavior and cursor precedence must agree. Keep criteria controls usable during feed requests. Stable IDs are specified in [contracts/search-and-feed.md](contracts/search-and-feed.md). Reserve a responsive minimum height for the results/loading region; no keepPreviousData across criteria. Loading and empty messages use status semantics. Clear filters returns focus to the search input using focus({ preventScroll: true }) after its empty-state button disappears; ordinary typing never moves focus. Feed retry/end focus rules remain unchanged.

Timer/listener and preparation cleanup must be idempotent; generation checks guard queued callbacks after disposal. Preserve the existing memoized FeedItem and projection boundaries. No new blanket memoization: any stable callback needed by a timer/listener must document that subscription boundary. Do not subscribe cards/feeds to live-price state or alter ProductPrice. Browser checks establish layout/scroll behavior; jsdom assertions alone cannot prove it.

## Verification and requirement traceability

| Requirements / outcomes | Planned evidence |
| --- | --- |
| FR-001–002, SC-001/006 | Controls/unit plus repository-backed integration: three fields independently, mixed case/whitespace, all five categories/All, AND semantics across different linked products, complete product visibility, labels/focus/disabled/test IDs. Browser widths 320/1280px. |
| FR-003/005, SC-002 | Fake-time checks at 299 and 300 ms, bursts, equal normalized criteria, category during draft without deadline reset, clear then timer expiry, editing after a pending own replace. |
| FR-004/005, SC-004 | Filtered first request, reload/remount, replace with scroll:false, delayed own acknowledgement, Back/Forward including equal-criteria history entries, Unicode/reserved values, duplicates/invalid category cleanup, unrelated params/hash preservation. |
| FR-006/007, SC-003 | Controlled initial and continuation successes/failures after newer results, aborted signal assertions, A→B→A cached-page revisit without GC timers, no stale-frame exposure, overlap/dedup/terminal preservation. |
| FR-007 | Pending Like/Save across criteria changes: success/rollback, retained-page reference identity, trimmed-page rollback safety, read cancellation during mutation and idle resumption. Existing interaction/render suites stay green. |
| FR-008/009, SC-005/006 | Filtered versus unfiltered emptiness, one-click reset and focus recovery, initial retry, retained continuation-error content, mounted input through loading, reserved layout space and no forced scroll. |
| FR-010 | Deterministic fake timers/deferred promises, Strict Mode replay, unmount with timer/navigation/preparation pending, listener cleanup, unchanged-reference assertions. |

## Validation and handoff

Before committing the specification, `npm run typecheck`, `npm run lint`, and `npm run test` passed (15 suites / 118 tests). Commit: `8678aad`. After planning, `npm run build` also passed against that unchanged application. These are baseline checks, not evidence that planned search behavior or its future Suspense composition exists. Feature-document links/placeholders and diff whitespace were verified.

After implementation run those commands plus `npm run build`, inspect physical source lines/prohibited constructs, and record actual search-test counts and browser results in quickstart/README. Planning ends here; generate tasks separately with `$speckit-tasks` before application changes. No external hooks file exists; before/after planning hooks are skipped.

## Complexity Tracking

No constitution violations. Two bounded lifecycle mechanisms are necessary: local draft/navigation generations prevent delayed URL writes; an Explore cache preparation gate prevents cached page flashes and preserves first-page optimistic fields. Neither stores duplicate canonical criteria. Trade-off: revisiting a filter refetches only its first page and intentionally discards its continuation history.

## UI polish implementation
Keep existing hooks, Query transactions, Zustand selectors and memo boundaries intact. Change presentation in existing components; add a shared decorative SVG icon primitive. Enhance the native category select with semantic pressed buttons using the existing onCategory callback. Keep connected retry visually hidden but accessible and disabled. Use a generated SVG video poster and local playback overlay state. Verify existing timing/render suites and focused presentation assertions, then capture desktop/mobile/search/empty/action screenshots.
