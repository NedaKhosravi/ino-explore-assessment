# Project map

```text
.
|-- AGENTS.md                  # Primary architecture and engineering rules
|-- PROJECT_MAP.md             # Repository path map
|-- README.md                  # Setup, architecture, verification, limitations
|-- package.json               # npm scripts and dependencies
|-- package-lock.json          # Reproducible dependency graph
|-- next.config.ts             # Next.js App Router configuration
|-- next-env.d.ts              # Next.js-managed TypeScript references
|-- tsconfig.json              # Strict TypeScript; @/* maps to src/*
|-- eslint.config.mjs          # Next.js rules, prohibited constructs, line cap
|-- postcss.config.mjs         # Tailwind CSS v4 PostCSS plugin
|-- vitest.config.ts           # React, jsdom, source alias, test setup
|-- .gitignore                 # Dependencies, builds, local environment files
|-- .gitattributes             # LF text and shell hook line endings
|-- .husky/
|   |-- pre-push               # Production build gate
|   `-- _/                     # Ignored Husky-generated executable wrappers
|-- .agents/skills/
|   |-- README.md              # Installed skills and reusable workflow index
|   |-- speckit-analyze/SKILL.md
|   |-- speckit-checklist/SKILL.md
|   |-- speckit-clarify/SKILL.md
|   |-- speckit-constitution/SKILL.md
|   |-- speckit-converge/SKILL.md
|   |-- speckit-implement/SKILL.md
|   |-- speckit-plan/SKILL.md
|   |-- speckit-specify/SKILL.md
|   `-- speckit-tasks/SKILL.md
|-- .specify/                  # Shared Spec Kit infrastructure
|   |-- .gitignore             # Machine-local workflow state exclusions
|   |-- init-options.json      # Initialization options and CLI version
|   |-- feature.json           # Ignored local pointer to the active feature
|   |-- integration.json       # Active Codex integration settings
|   |-- integrations/
|   |   |-- codex.manifest.json
|   |   `-- speckit.manifest.json
|   |-- memory/
|   |   |-- .constitution-template.json
|   |   `-- constitution.md    # Project principles aligned with AGENTS.md
|   |-- templates/
|   |   |-- checklist-template.md
|   |   |-- constitution-template.md
|   |   |-- plan-template.md
|   |   |-- spec-template.md
|   |   `-- tasks-template.md
|   |-- scripts/powershell/
|   |   |-- check-prerequisites.ps1
|   |   |-- common.ps1
|   |   |-- create-new-feature.ps1
|   |   |-- markdown_sections.py
|   |   |-- resolve-template.ps1
|   |   |-- setup-plan.ps1
|   |   `-- setup-tasks.ps1
|   `-- workflows/
|       |-- workflow-registry.json
|       `-- speckit/workflow.yml
|-- docs/
|   |-- README.md              # Supplementary documentation index
|   |-- git-workflow.md        # Branches, commit gates, pre-push build hook
|   |-- spec-kit-workflow.md   # Initialization and feature lifecycle
|   |-- adr/                  # Planned architecture decision records
|   |-- features/             # Planned supplementary feature explanations
|   `-- performance/
|       |-- data-reference-stability.md # Verified domain-reference evidence
|       `-- explore-reference-stability.md # Planned feature 02 render evidence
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
|   `-- 002-explore-feed-and-ui/
|       |-- spec.md           # Primitives, feed, product cards, optimistic actions
|       |-- checklists/requirements.md # Reviewed specification quality
|       |-- plan.md           # Component boundaries, cache transactions, gates
|       |-- research.md       # Official guidance and repository-based decisions
|       |-- data-model.md     # State ownership and interaction transitions
|       |-- contracts/ui-and-cache.md # Public UI, test identity and cache contracts
|       |-- quickstart.md     # Planned feature validation and expected outcomes
|       `-- tasks.md          # Story-ordered implementation tasks and gates
|-- src/
|   |-- app/
|   |   |-- layout.tsx        # Root HTML, metadata, provider composition
|   |   |-- page.tsx          # Explore foundation landing page
|   |   |-- providers.tsx     # Stable client QueryClientProvider
|   |   |-- explore-client.tsx # Planned effect-owned repository composition
|   |   `-- globals.css       # Tailwind import and base styles
|   |-- features/
|   |   |-- explore/.gitkeep  # Reserved feed, interactions, price integration
|   |   |                     # Planned files listed in feature 02 plan.md
|   |   `-- search/.gitkeep   # Reserved search, category, URL handling
|   |-- shared/ui/.gitkeep    # Planned tokens.css, primitives/media and index.ts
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
    |   |-- app.test.tsx      # Landing page and Query client lifecycle
    |   |-- data-services.test.ts # Contract substitution tests
    |   |-- data-lifecycle.test.ts # Reset/dispose lifecycle tests
    |   |-- explore-feed.test.tsx # Planned pagination/recovery tests
    |   |-- explore-interactions.test.tsx # Planned optimistic action/race tests
    |   `-- explore-stability.test.tsx # Planned render/reference evidence
    |-- helpers/data-contract-suite.ts # Reusable interface assertions
    |-- helpers/explore-driver.tsx # Planned injected repositories and render probes
    |-- helpers/intersection-observer.ts # Planned controlled observer fixture
    |-- unit/ui/              # Planned primitive and media tests (feature 02)
    |-- unit/explore/         # Planned ProductCard, cache and coordinator tests
    |-- unit/data/            # Data unit suites
    |   |-- seed.test.ts
    |   |-- explore-repository.test.ts
    |   |-- mutations.test.ts
    |   `-- price-stream.test.ts
    `-- e2e/                  # Planned optional Playwright tests
```
