# Ino Social Commerce — Explore Frontend Technical Assessment

## Purpose and documentation

This file is the primary single source of truth for architecture, coding standards,
state ownership, performance, and acceptance criteria within a **10-hour engineering
window**. Build an Explore feed where users discover creator content linked to
products, like and save content, search and filter, and receive live product prices.

- Consult [PROJECT_MAP.md](PROJECT_MAP.md) for all file and folder locations;
  keep it current as paths are introduced or changed. Planned paths are marked there.
- Put Spec Kit feature specifications, plans, and tasks in `specs/`; keep detailed
  technical explanations, ADRs, and performance notes in [docs/](docs/README.md).
- Before specialized tasks, check [.agents/skills/](.agents/skills/README.md) for
  installed skills and reusable workflows. Spec Kit skills are installed; no
  additional custom skills exist initially.
- Keep normative requirements here; supplementary documents explain decisions
  without duplicating or contradicting these rules.
- This scaffold defines implementation requirements; it does not claim that the
  application, seed data, tests, or tooling already exist.

## Git Workflow & Commit Rules

- **Branching strategy (GitHub Flow):** `main` must always remain clean,
  buildable, type-safe, and passing all tests. Never commit half-finished work
  directly to `main`. Create a short-lived branch for each milestone, such as
  `chore/project-setup`, `feat/data-layer-and-mock-api`, `feat/design-system`,
  `feat/explore-feed`, `feat/interactions-optimistic-ui`,
  `feat/search-and-url-sync`, `feat/realtime-price-stream`,
  `test/unit-and-integration`, or `docs/readme-and-architecture`.
- **Conventional Commits:** Every commit message must follow
  `<type>(<scope>): <concise imperative description>`. Allowed types are `chore`,
  `feat`, `perf`, `fix`, `test`, and `docs`; scope is mandatory. Strictly prohibit
  vague messages such as `wip`, `fix`, `update`, or `changes`.
- **Pre-commit verification gate:** Before staging or committing any changes,
  always review `git diff` (including new files and any staged diff) for compliance
  with the source component cap of fewer than 200 physical lines, zero explicit
  `any` types, and zero `eslint-disable` comments. Always run and pass the
  `typecheck`, `lint`, and `test` scripts before committing. Missing scripts or
  failed checks block committing; do not bypass the gate or claim checks passed.
- **Pre-push build gate:** Husky runs `npm run build` through `.husky/pre-push`
  before every push; a failed production build blocks the push. `npm install`
  activates hooks through the `prepare` script. Do not bypass this gate.
- **Atomic commits:** Keep each commit focused on a single logical change so
  `git log --oneline` tells a clear architectural story. Include relevant tests
  with the behavior they verify, rather than deferring all tests to the end.
- Follow [docs/git-workflow.md](docs/git-workflow.md) for branch naming, the
  detailed milestone commit plan, PR/merge guidelines, and the pre-submission
  checklist. These rules also apply to documentation-only commits.

## Spec-Driven Development (Spec Kit)

Every major feature or milestone must complete the following preparation before
implementation code is written, then execute the implementation step:

1. **Constitution:** Establish `.specify/memory/constitution.md` once and check it
   for each feature. Align all specs and plans with AGENTS.md: source component
   files under 200 physical lines, zero explicit `any`, zero `eslint-disable`
   comments, stable `data-testid` attributes, explicit `cursor-pointer` and disabled
   `cursor-not-allowed`, keyboard/ARIA accessibility, layered architecture, and
   isolated per-product real-time price rendering. Keep the constitution aligned
   with this file; resolve conflicts before proceeding.
2. **Specify (`spec.md`):** Define what and why: user flows, edge cases, scope, and
   verifiable acceptance criteria. Avoid premature implementation details.
3. **Plan (`plan.md`):** Define how: component boundaries, server/client/URL/local
   state separation, TypeScript contracts, and performance/testing strategy.
4. **Tasks (`tasks.md`):** Break the plan into small, dependency-ordered, verifiable,
   atomic tasks with acceptance checks and suggested Conventional Commit messages.
5. **Implement:** Execute tasks one by one, update completion status only after
   verification, and pass `typecheck`, `lint`, and `test` before every commit.

Keep this practical within the 10-hour window: use concise specs for Data Layer &
Mock API, Explore Feed & Interactions, Search/Filter & URL Sync, and Real-Time
Price Stream. Trivial chores need no new spec; changes to feature behavior must
update the relevant existing artifacts before implementation.

Keep shared Spec Kit artifacts under `.specify/` (templates, scripts, constitution)
and feature artifacts under the standard root `specs/<feature-name>/` layout,
including any CLI-generated numeric prefix. Do not duplicate specs in `docs/` or
create a second constitution at `memory/constitution.md`. Generated agent command
or skill entry points may use integration-specific paths outside `.specify/`.
See [docs/spec-kit-workflow.md](docs/spec-kit-workflow.md) for exact commands,
feature mapping, branch integration, and the spec checklist.

## Stack and engineering scope

- TypeScript with strict mode enabled; React; Tailwind CSS.
- Use **Next.js (App Router)** with `src/app/` and commit all required
  configuration. Reviewers must need zero manual configuration to run the mock app.
- Use TanStack Query for server state, Zustand for shared client/UI and real-time
  price state, Vitest with React Testing Library for unit/integration tests, and
  optionally Playwright for E2E tests.
- Prefer a complete, reviewable vertical slice in the available window. Record
  incomplete requirements and trade-offs honestly; do not silently relax them.
- Reserve room for future AI Shopping Chat, Product Detail, Creator Profile, Live
  Shopping, and Seller Dashboard features without implementing them in this scope.

## Architecture and dependency rules

Use the layered paths listed in PROJECT_MAP.md:

- `src/app/`: Next.js App Router routes, application shell, providers, and composition.
- `src/features/explore/`: feed, pagination, interactions, and integration of live
  prices into the Explore experience.
- `src/features/search/`: debounced search, category filtering, and URL integration.
- `src/shared/ui/`: reusable design system, including color, typography, spacing,
  and radius tokens; Button, Input, Badge, Spinner, and Skeleton primitives.
- `src/data/`: domain types, service/repository contracts, mock implementations,
  seed data, and the real-time price stream adapter.

The app composes features; features consume shared UI and data contracts. Shared
UI must not import feature or app code. Data must not import React UI or routing.
Avoid feature-to-feature internals imports; compose through explicit public
contracts. UI components must never import mock seed data or transport internals.
Swap mock repositories and stream adapters at a composition boundary so moving
to HTTP/WebSocket implementations does not require UI changes.

## Coding and accessibility standards

- Every source component file must remain **under 200 physical lines** (199 maximum,
  including comments and blank lines). Extract focused subcomponents and custom
  hooks when a file approaches the cap; do not compress formatting to evade it.
- Prohibit explicit `any` types and all `eslint-disable` comments. Configure strict
  TypeScript and linting accordingly. Use `unknown` plus narrowing at boundaries.
- Define typed props, domain entities, service results, and errors. Keep side
  effects out of rendering and make effects safe under React Strict Mode.
- Apply explicit `cursor-pointer` to every interactive control and explicit
  `cursor-not-allowed` when disabled; disabled styles must take precedence.
- Give all interactive UI elements, feed items, and product cards explicit,
  stable `data-testid` attributes. Use entity IDs for repeated items, not indexes.
- Use semantic controls, keyboard-operable actions, visible focus, associated
  input labels, and meaningful ARIA labels. Expose toggle state with `aria-pressed`,
  loading/status changes accessibly, and media with appropriate alternatives.
- A disabled appearance must correspond to disabled behavior. Preserve readable
  contrast and accessible mobile touch targets.

## Data contracts and mock services

Define service interfaces for paginated feed retrieval, `toggleLike()`,
`toggleSave()`, and price-stream subscription. Feed queries accept search,
category, pagination, and an abort signal. Mutation responses return authoritative
state/counts. Components depend on these contracts, not concrete mock behavior.

Provide deterministic, internally consistent seed data with at least:

| Entity | Minimum | Required fields |
| --- | --- | --- |
| Content | 20 | `id`, `creator`, `caption`, `mediaUrl`, `mediaType`, `publishedAt`, `likeCount`, `isLiked`, `saveCount`, `isSaved`, linked `productIds` |
| Product | 30 | `id`, `title`, `brand`, `image`, `price`, `currency`, `category`, `stockStatus` |
| Creator | 8 | `id`, `displayName`, `avatar` |
| PriceUpdate | Periodic events | `productId`, `newPrice`, `timestamp` |

All references must resolve. Define timestamp formats, supported media types,
currency/price representation, and stock status values explicitly. Seed prices
are the fallback until a live value arrives. Supply a predictable pagination
contract, controllable latency, and reproducible failures/disconnections so error
handling and rollback can be reviewed and tested without external services.

## State ownership

| State | Owner and rules |
| --- | --- |
| Server state | TanStack Query owns feed pages, products, creators, request lifecycle, cached results, and optimistic Like/Save patches. |
| Shareable search/filter | URL query parameters are canonical; derive query keys and committed search/category from them. Support direct links and browser back/forward. |
| Shared client/UI state | Zustand owns genuinely shared transient UI state; avoid duplicating Query or URL state. |
| Real-time state | A dedicated normalized Zustand price store owns live price values/timestamps keyed by `productId` and connection state. |
| Local component state | Own input drafts, transient focus/expansion, and other state used by a single component locally. |

Query keys must include the committed search and category. Debounce input before
committing search to the URL/query, reset pagination when criteria change, and
cancel obsolete requests. Propagate abort signals through repositories. Ensure
late responses cannot replace results for newer criteria even if a transport
ignores cancellation. Keep URL and input synchronized without update loops.

## Feature acceptance criteria

### Explore feed and products

- Request an initial page of 20 content items; implement infinite scroll or
  pagination with a visible loading state and a reliable end-of-results state.
- Deduplicate by stable content ID across pages. Prevent duplicate in-flight
  page requests and reset the cursor when search/category changes.
- Include loading skeletons, empty results, error states with retry, and a
  mobile-first responsive layout. Preserve usable loaded content on page errors.
- Build a reusable ProductCard visually distinct from creator/content information.
  Show every product field: ID, title, brand, image, formatted current price,
  currency, category, and stock status. Keep its price display independently subscribed.

### Like and Save

- Implement `toggleLike()` and `toggleSave()` with immediate optimistic state/count
  changes and automatic rollback on failure; expose actionable error feedback.
- Cancel conflicting reads, capture the affected prior state, patch matching
  cached items immutably, and reconcile with authoritative results on success.
- Define a per-item/action concurrency policy (for example, serialize repeated
  toggles). A failed mutation must not overwrite a later successful mutation or
  an independent Like/Save operation. Never roll back an entire feed snapshot
  when that would erase unrelated updates.
- Preserve references for untouched items/pages. Unrelated feed items must not
  re-render as a result of a Like/Save change.

### Search and filter

- Search captions, creator names, and linked product titles; combine search with
  category filtering and handle empty results.
- Debounce search, synchronize URL query parameters, and prevent stale responses
  and mixed pages across criteria. Cover back/forward navigation and rapid edits.

### Real-time prices — highest-weight challenge

- Simulate backend-pushed periodic `PriceUpdate` events through a mock WebSocket
  or event emitter adapter. Expose connected, disconnected, and reconnecting states.
- Keep stream lifecycle outside individual product cards. Manage a shared
  subscription, bounded reconnect attempts/backoff, and explicit retry after
  exhaustion. Retain the last known prices while disconnected.
- Clean up listeners, timers, subscriptions, and reconnect work on unmount;
  prevent duplicate streams under Strict Mode and avoid callbacks after disposal.
- Store live prices atomically by `productId` in Zustand. Update only the changed
  entry and preserve all unchanged entries' references. Ignore duplicate or older
  timestamps according to a documented deterministic ordering policy.
- Subscribe inside the smallest price display using a selector keyed by
  `productId`. Select stable primitives or use appropriate selector equality;
  do not subscribe a feed, card, or list to the entire price map.
- Price events must not rewrite Query feed data or cause feed/list/card renders.
  Only price displays for the affected product may re-render, including multiple
  visible instances of that same product. Isolate connection-status subscribers.
- Justify each `React.memo`, `useMemo`, and `useCallback` with a concrete identity
  boundary or measured cost; avoid blanket memoization. Record render-count or
  Profiler evidence for price isolation and unchanged-item referential stability.

## Verification and delivery

Require automated Vitest + React Testing Library coverage for:

- Like and Save optimistic success and failure rollback, count consistency, and
  the chosen repeated-toggle/concurrent-mutation policy.
- Debounced search plus category filtering, empty results, URL synchronization,
  and out-of-order responses that cannot replace the latest results.
- Price updates affecting only the relevant displays, unchanged reference/render
  stability, disconnection/reconnection, and listener/timer cleanup on unmount.
- ProductCard fields, accessible interactions, test IDs, disabled behavior, and
  correct fallback/live price formatting.

Use fake timers and controllable service promises/events to make timing tests
deterministic. Prefer user-observable behavior; use render instrumentation where
the performance requirement specifically needs it. Place tests according to
PROJECT_MAP.md. Playwright E2E is optional and must be identified as such.

Before delivery, run configured type checks, lint, required tests, and production
build. Check the component line cap and prohibited constructs. Report commands
and actual outcomes; never imply an unrun check passed.

The final README.md must include:

- [ ] Prerequisites, exact install/setup/run/test/typecheck/lint/build commands.
- [ ] Chosen framework and architecture, linking to PROJECT_MAP.md and this file.
- [ ] Server, client/UI, URL, local, and real-time state ownership.
- [ ] Mock services, seed data, pagination, and reproducible failure controls.
- [ ] Price stream lifecycle, reconnect behavior, selector boundaries, and evidence
      of render isolation and referential stability.
- [ ] Performance decisions, memoization justifications, and trade-offs.
- [ ] Test coverage, checks run, known limitations, and incomplete requirements.
- [ ] Transparent AI usage notes: tools used, work assisted/generated, and human
      review/verification actually performed.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
