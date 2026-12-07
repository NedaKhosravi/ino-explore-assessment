# Project map

## Virtualized feed

| Path | Responsibility |
| --- | --- |
| `specs/006-virtualized-feed/spec.md` | Windowed-feed acceptance and preserved guarantees |
| `specs/006-virtualized-feed/checklists/requirements.md` | Reviewed specification quality |
| `specs/006-virtualized-feed/plan.md` | Architecture, state boundaries and implementation gates |
| `specs/006-virtualized-feed/research.md` | Verified virtualizer guidance and design decisions |
| `specs/006-virtualized-feed/data-model.md` | Geometry, focus and transient action-feedback lifecycles |
| `specs/006-virtualized-feed/contracts/windowed-feed.md` | UI compatibility, internal boundaries and lifecycle contract |
| `specs/006-virtualized-feed/quickstart.md` | Deterministic/browser validation guide and recorded outcomes |
| `specs/006-virtualized-feed/tasks.md` | Dependency-ordered implementation tasks, acceptance checkpoints and commit groups |

`.specify/feature.json` selects this feature for downstream Spec Kit commands.
The following paths implement and verify measured window scrolling:

| Path | Responsibility |
| --- | --- |
| `src/features/explore/feed-window-types.ts` | Typed geometry, range and focus contracts |
| `src/features/explore/feed-window-layout.ts` | Parity mapping, range union and total extent |
| `src/features/explore/use-feed-window.ts` | Dynamically measured window virtualizer integration |
| `src/features/explore/use-feed-geometry.ts` | Capability, origin, width and breakpoint observation |
| `src/features/explore/use-feed-anchor.ts` | Coordinated reading-anchor correction |
| `src/features/explore/use-feed-window-focus.ts` | Bounded focus retention and keyboard handoff |
| `src/features/explore/action-feedback-store.ts` | Session-scoped action failures surviving card unmount |
| `tests/helpers/feed-geometry.ts`, `tests/helpers/large-feed.ts` | Controlled geometry and resolvable large fixtures |
| `tests/unit/explore/feed-window-layout.test.ts`, `tests/unit/explore/action-feedback-store.test.ts` | Layout and feedback contracts |
| `tests/integration/virtualized-feed.test.tsx` | Bounded DOM, traversal, dynamic height and pagination |
| `tests/integration/virtualized-feed-focus.test.tsx` | Keyboard continuity and focus exception |
| `tests/integration/virtualized-feed-interactions.test.tsx` | Action settlement across virtual unmount/remount |
| `tests/integration/virtualized-feed-isolation.test.tsx` | Real render/reference isolation on measured path |
| `tests/integration/virtualized-feed-hydration.test.tsx` | Matching hydration and readable no-layout fallback |
| `e2e/virtualized-feed.spec.ts` | Actual Chrome scrolling and layout verification |
| `e2e/window-helpers.ts` | Traversal, loaded-count and window-scroll browser helpers |
| `tests/integration/virtualized-feed-layout.test.tsx` | Measured append, anchor, resize and Strict Mode teardown |
| `tests/integration/virtualized-feed-pagination.test.tsx` | Measured continuation, offline guards and obsolete criteria |
| `docs/performance/feed-virtualization.md` | Measured DOM, anchor and isolation evidence |

Existing integration points and verification gates are listed in the feature plan.

## Offline/PWA additions

| Path | Responsibility |
| --- | --- |
| `specs/005-offline-and-pwa/{spec,plan,tasks}.md` | Acceptance, architecture and verified tasks |
| `src/app/manifest.ts` | App Router standalone manifest |
| `src/app/service-worker-registration.tsx` | Production-only worker registration |
| `src/app/offline-banner.tsx` | Isolated connectivity announcements and dismissal |
| `src/shared/use-online-status.ts` | Hydration-safe native browser connectivity subscription |
| `public/sw.js` | Versioned static cache and navigation fallback |
| `public/offline.html` | Self-contained offline launch shell |
| `public/icons/icon.svg` | Vector app identity |
| `public/icons/icon-192.png`, `public/icons/icon-512.png` | Install icons |
| `public/icons/apple-touch-icon.png` | 180px Apple icon |
| `tests/helpers/connectivity.ts` | Controlled navigator state and browser events |
| `tests/helpers/service-worker-driver.ts` | Worker VM, fetch and Cache API harness |
| `tests/unit/ui/online-status.test.tsx` | Hook hydration, banner, listeners and timers |
| `tests/unit/ui/pwa-metadata.test.ts` | Manifest, metadata, token colors and icon validation |
| `tests/unit/ui/service-worker-registration.test.tsx` | Registration environment/support/failure |
| `tests/unit/ui/service-worker.test.ts` | Shell cache, network fallback and exclusions |
| `tests/unit/explore/offline-stream.test.ts` | Offline pause, bounded recovery and cleanup |
| `tests/integration/offline-actions.test.tsx` | Offline mutation/pagination guards and data retention |
| `e2e/offline.spec.ts` | Desktop/mobile connectivity recovery and install metadata |

The existing price-render-isolation suite also measures offline/online transitions.
`next.config.ts` supplies no-store worker headers; `layout.tsx` supplies viewport
and Apple metadata. The existing tree below describes the remaining paths.

```text
.
|-- AGENTS.md                  # Primary architecture and engineering rules
|-- PROJECT_MAP.md             # Repository path map
|-- README.md                  # Setup, architecture, verification, limitations
|-- screen-shots/              # Refreshed desktop/mobile UI captures; before/ retains originals
|-- package.json               # npm scripts and dependencies
|-- package-lock.json          # Reproducible dependency graph
|-- next.config.ts             # Next.js App Router configuration
|-- next-env.d.ts              # Next.js-managed TypeScript references
|-- tsconfig.json              # Strict TypeScript; @/* maps to src/*
|-- eslint.config.mjs          # Next.js rules, prohibited constructs, line cap
|-- postcss.config.mjs         # Tailwind CSS v4 PostCSS plugin
|-- vitest.config.ts           # React, jsdom, source alias, test setup
|-- playwright.config.ts       # Managed Next server, desktop/mobile Chromium, failure artifacts
|-- .gitignore                 # Dependencies, builds, local environment files
|-- .gitattributes             # LF text and shell hook line endings
|-- .husky/
|   |-- pre-push               # Production build gate
|   `-- _/                     # Ignored Husky-generated executable wrappers
|-- .agents/skills/            # Installed speckit-*/SKILL.md; index in README.md
|-- .specify/                  # Shared Spec Kit infrastructure (see docs/spec-kit-workflow.md)
|   |-- memory/constitution.md # Single project constitution
|   |-- templates/            # Spec, plan, tasks, checklist and constitution templates
|   |-- scripts/powershell/   # Feature resolution, prerequisites and artifact setup
|   |-- integrations/         # Codex and Spec Kit manifests
|   `-- workflows/            # Workflow registry and speckit/workflow.yml
|-- docs/
|   |-- README.md              # Supplementary documentation index
|   |-- git-workflow.md        # Branches, commit gates, pre-push build hook
|   |-- spec-kit-workflow.md   # Initialization and feature lifecycle
|   |-- adr/                  # Planned architecture decision records
|   |-- features/             # Planned supplementary feature explanations
|   `-- performance/
|       |-- data-reference-stability.md # Verified domain-reference evidence
|       |-- explore-reference-stability.md # Verified interaction render evidence
|       |-- dark-mode.md       # Theme ownership, contrast and render/browser evidence
|       `-- price-render-isolation.md # measured price/render/lifecycle evidence
|-- specs/                    # Canonical feature artifacts
|   |-- 001-data-layer-and-mock-api/
|   |   |-- spec.md           # Data contracts, seeds, mock API, stream adapter
|   |   |-- checklists/requirements.md # Reviewed specification quality
|   |   |-- plan.md           # Architecture, boundaries and verification plan
|   |   |-- research.md       # Repository-based design decisions
|   |   |-- data-model.md     # Entity validation and state transitions
|   |   |-- contracts/data-services.md # Repository, stream and mock controls
|   |   |-- quickstart.md     # Runnable service validation scenarios
|   |   `-- tasks.md          # Ordered implementation tasks and acceptance checks
|   |-- 002-explore-feed-and-ui/
|   |   |-- spec.md           # Primitives, feed, product cards, optimistic actions
|   |   |-- checklists/requirements.md # Reviewed specification quality
|   |   |-- plan.md           # Component boundaries, cache transactions, gates
|   |   |-- research.md       # Official guidance and repository-based decisions
|   |   |-- data-model.md     # State ownership and interaction transitions
|   |   |-- contracts/ui-and-cache.md # Public UI, test identity and cache contracts
|   |   |-- quickstart.md     # Feature validation and recorded outcomes
|   |   `-- tasks.md          # Story-ordered implementation tasks and gates
|   |-- 003-search-and-url-sync/
|   |   |-- spec.md           # Debounced search, categories, stale results and URL sync
|   |   |-- checklists/requirements.md # Reviewed specification quality
|   |   |-- plan.md           # URL/draft boundaries, cache preparation and verification
|   |   |-- research.md       # Installed guides, alternatives and race decisions
|   |   |-- data-model.md     # Criteria validation, ownership and lifecycle transitions
|   |   |-- contracts/search-and-feed.md # Public search, empty slot and test identities
|   |   |-- quickstart.md     # Validation scenarios and implementation evidence
|   |   `-- tasks.md          # Story-ordered search implementation and acceptance gates
|   `-- 004-realtime-price-stream/
|       |-- spec.md           # Live prices, render isolation and connection lifecycle
|       |-- checklists/requirements.md # Reviewed specification quality
|       |-- plan.md           # Session store, selector boundaries and lifecycle design
|       |-- research.md       # Verified interfaces, alternatives and lifecycle traps
|       |-- data-model.md     # Price ordering, validation and state transitions
|       |-- contracts/live-prices.md # public composition and UI contracts
|       |-- quickstart.md     # deterministic and browser validation scenarios
|       `-- tasks.md          # Verified implementation tasks and acceptance gates
|-- e2e/                      # Optional browser suite, isolated from Vitest
|   |-- explore.spec.ts       # Six journeys on both desktop and mobile
|   |-- fixtures.ts           # Automatic console/page-error guard and local image responses
|   `-- helpers.ts            # Feed, URL and controlled-clock interaction assertions
|-- src/
|   |-- app/
|   |   |-- layout.tsx        # Root HTML, metadata, provider composition
|   |   |-- page.tsx          # Explore page shell and feature composition
|   |   |-- providers.tsx     # Stable client QueryClientProvider
|   |   |-- explore-client.tsx # Effect-owned services/store and live header composition
|   |   `-- globals.css       # Tailwind import and base styles
|   |-- features/
|   |   |-- explore/
|   |   |   |-- index.ts      # Public feed, criteria/dependency types and coordinator
|   |   |   |-- types.ts      # Criteria, cache, action and dependency contracts
|   |   |   |-- explore-feed.tsx # Criteria preparation gate and empty-state slot
|   |   |   |-- explore-feed-results.tsx # Query/results consumer and focus targets
|   |   |   |-- feed-list.tsx # Windowed parity masonry with stable item dependencies
|   |   |   |-- feed-item.tsx # Memoized creator/content/product boundary
|   |   |   |-- content-media.tsx # Lazy image/video and failure alternatives
|   |   |   |-- product-card.tsx # Complete linked product and stock badges
|   |   |   |-- product-price.tsx # Isolated live/fallback price and direction feedback
|   |   |   |-- price-types.ts # live entry/state/context contracts
|   |   |   |-- price-event.ts # unknown-event validation and timestamp conversion
|   |   |   |-- price-store.ts # session-scoped vanilla Zustand store
|   |   |   |-- price-stream-binding.ts # guarded paired subscriptions and cleanup
|   |   |   |-- price-provider.tsx # stable context and binding effect
|   |   |   |-- use-product-live-price.ts # per-product atomic selector
|   |   |   |-- use-price-feedback.ts # local direction/expiry lifecycle
|   |   |   |-- live-price-status.tsx # status-only header badge and retry
|   |   |   |-- content-actions.tsx # Scoped Like/Save and retry controls
|   |   |   |-- feed-status.tsx # Loading/error/retry/terminal presentations
|   |   |   |-- feed-cache.ts # Stable projections and immutable field patches
|   |   |   |-- action-transaction.ts # Cancel/capture/patch/reconcile/rollback
|   |   |   |-- interaction-coordinator.ts # Locks, revisions and abortable waiters
|   |   |   |-- use-explore-feed.ts # Infinite pages, races and read resumption
|   |   |   |-- use-feed-criteria.ts # Exact-key first-page preparation gate
|   |   |   |-- use-load-more.ts # Observer/manual cursor request guard
|   |   |   |-- use-feed-focus.ts # Successful retry and end focus handoff
|   |   |   `-- use-content-action.ts # Query mutation and per-action busy state
|   |   `-- search/
|   |       |-- index.ts      # Public search controls, empty state and hook
|   |       |-- types.ts      # Typed criteria and controlled props
|   |       |-- search-params.ts # URL parsing, normalization and serialization
|   |       |-- use-search-criteria.ts # Next URL/navigation integration
|   |       |-- use-search-draft.ts # Draft debounce and generation cleanup
|   |       |-- search-controls.tsx # Sticky inline search, category pills and accessible select
|   |       `-- search-empty-state.tsx # Filtered-empty reset presentation
|   |-- shared/ui/
|   |   |-- icon.tsx          # Decorative SVG search, heart, bookmark and play icons
|   |   |-- index.ts          # Public primitive exports
|   |   |-- tokens.css        # Semantic colors, type, spacing and radius
|   |   |-- theme-init.ts     # Typed preference contract and static pre-paint bootstrap
|   |   |-- theme-provider.tsx # Isolated Zustand theme store, useTheme and lifecycle
|   |   |-- theme-toggle.tsx  # Accessible Sun/Moon header button
|   |   |-- button.tsx        # Native semantic button with disabled/focus states
|   |   |-- input.tsx         # Associated label and native input
|   |   |-- badge.tsx         # Readable semantic status variants
|   |   |-- spinner.tsx       # Accessible or decorative progress
|   |   |-- skeleton.tsx      # Decorative loading placeholder
|   |   `-- media.tsx         # Lazy Next Image and accessible fallback
|   `-- data/
|       |-- index.ts          # Public type exports
|       |-- types.ts          # Domain entities and scalar conventions
|       |-- errors.ts         # Typed errors and narrowing guard
|       |-- contracts/
|       |   |-- explore-repository.ts # Feed/mutation contracts
|       |   `-- price-stream-client.ts # Stream lifecycle contract
|       `-- mock/
|           |-- index.ts      # Factories and control exports
|           |-- seed.ts       # Seed assembly/integrity validation
|           |-- creators.ts   # 8 creator fixtures
|           |-- products.ts   # 30 product fixtures
|           |-- content.ts    # 36 content fixtures
|           |-- controls.ts   # Latency/failure/reset management
|           |-- delay.ts      # Cancellation-aware delays
|           |-- cursor.ts     # Cursor encoding/validation
|           |-- explore-repository.ts # Filtered immutable feed
|           |-- mutations.ts  # Action-scoped mutation queues
|           |-- price-stream.ts # Shared stream lifecycle
|           |-- price-events.ts # Deterministic event generation
|           `-- reconnect.ts  # Bounded retry scheduler
`-- tests/
    |-- setup.ts              # jest-dom matchers and RTL cleanup
    |-- integration/
    |   |-- app.test.tsx      # Explore entry, Query client and session lifecycle
    |   |-- theme-hydration.test.tsx # Dark bootstrap with stable hydrated toggle DOM
    |   |-- data-services.test.ts # Contract substitution tests
    |   |-- data-lifecycle.test.ts # Reset/dispose lifecycle tests
    |   |-- explore-feed.test.tsx # Pagination/recovery/criteria/focus tests
    |   |-- explore-criteria.test.tsx # Cached revisits, preparation and mutation races
    |   |-- explore-interactions.test.tsx # Optimistic action/concurrency/race tests
    |   |-- explore-stability.test.tsx # Strict Mode render/reference evidence
    |   |-- search-and-url-sync.test.tsx # Search/category/URL integration
    |   |-- realtime-prices.test.tsx # fallback/live/interaction integration
    |   |-- price-render-isolation.test.tsx # actual boundary render/reference proof
    |   |-- price-lifecycle.test.tsx # retry, Strict Mode and cleanup tests
    |   |-- search-navigation.test.tsx # Delayed acknowledgements, history and cleanup
    |   `-- search-races.test.tsx # Ignored cancellation and stale initial/page responses
    |-- helpers/data-contract-suite.ts # Reusable interface assertions
    |-- helpers/explore-driver.tsx # Controlled repositories, promises and Query setup
    |-- helpers/intersection-observer.ts # Controlled observer fixture
    |-- helpers/navigation-driver.tsx # Delayed Next navigation harness
    |-- helpers/price-stream-driver.ts # controlled client and captured callbacks
    |-- helpers/price-render-probes.tsx # test-only real-boundary instrumentation
    |-- unit/search/          # Search unit suites
    |   |-- search-params.test.ts # Parsing, normalization and URL preservation
    |   |-- search-controls.test.tsx # Accessibility, IDs and disabled behavior
    |   `-- search-draft.test.tsx # Debounce, reset and cleanup timing
    |-- unit/ui/
    |   |-- primitives.test.tsx # Labels, focus, disabled controls and status semantics
    |   |-- theme.test.tsx    # Preference precedence, persistence and listener cleanup
    |   `-- media.test.tsx    # Lazy images, alternatives and error reset
    |-- unit/explore/
    |   |-- product-card.test.tsx # All fields, stock, price and media fallback
    |   |-- feed-list.test.tsx # Masonry parity, append identity and responsive cleanup
    |   |-- price-store.test.ts # event ordering, validation and references
    |   |-- price-stream-binding.test.ts # registration and stale-callback guards
    |   |-- price-feedback.test.tsx # direction, expiry and cleanup
    |   |-- live-price-status.test.tsx # header status and retry accessibility
    |   |-- feed-cache.test.ts # Deduplication, patch isolation and references
    |   `-- interaction-coordinator.test.ts # Guard, revision and cleanup cases
    `-- unit/data/            # Data unit suites
    |   |-- seed.test.ts
    |   |-- explore-repository.test.ts
    |   |-- mutations.test.ts
    |   `-- price-stream.test.ts
```
