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
|   `-- performance/          # Planned measurement evidence
|-- specs/                    # Canonical feature artifacts
|   `-- 001-data-layer-and-mock-api/
|       |-- spec.md           # Data contracts, seeds, mock API, stream adapter
|       |-- checklists/requirements.md # Reviewed specification quality
|       |-- plan.md           # Architecture, boundaries and verification plan
|       |-- research.md       # Repository-based design decisions
|       |-- data-model.md     # Entity validation and state transitions
|       |-- contracts/data-services.md # Repository, stream and mock controls
|       |-- quickstart.md     # Planned runnable validation scenarios
|       `-- tasks.md          # Ordered implementation tasks and acceptance checks
|-- src/
|   |-- app/
|   |   |-- layout.tsx        # Root HTML, metadata, provider composition
|   |   |-- page.tsx          # Explore foundation landing page
|   |   |-- providers.tsx     # Stable client QueryClientProvider
|   |   `-- globals.css       # Tailwind import and base styles
|   |-- features/
|   |   |-- explore/.gitkeep  # Reserved feed, interactions, price integration
|   |   `-- search/.gitkeep   # Reserved search, category, URL handling
|   |-- shared/ui/.gitkeep    # Reserved tokens and UI primitives
|   `-- data/
|       |-- .gitkeep          # Current placeholder; entries below are planned
|       |-- index.ts          # Planned public type exports
|       |-- types.ts          # Planned domain entities and scalar conventions
|       |-- errors.ts         # Planned typed errors and narrowing guard
|       |-- contracts/
|       |   |-- explore-repository.ts # Planned feed/mutation contracts
|       |   `-- price-stream-client.ts # Planned stream lifecycle contract
|       `-- mock/
|           |-- index.ts      # Planned factories and control exports
|           |-- seed.ts       # Planned seed assembly/integrity validation
|           |-- creators.ts   # Planned 8 creator fixtures
|           |-- products.ts   # Planned 30 product fixtures
|           |-- content.ts    # Planned 36 content fixtures
|           |-- controls.ts   # Planned latency/failure/reset management
|           |-- delay.ts      # Planned cancellation-aware delays
|           |-- cursor.ts     # Planned cursor encoding/validation
|           |-- explore-repository.ts # Planned filtered immutable feed
|           |-- mutations.ts  # Planned action-scoped mutation queues
|           |-- price-stream.ts # Planned shared stream lifecycle
|           |-- price-events.ts # Planned deterministic event generation
|           `-- reconnect.ts  # Planned bounded retry scheduler
`-- tests/
    |-- setup.ts              # jest-dom matchers and RTL cleanup
    |-- integration/
    |   |-- app.test.tsx      # Landing page and Query client lifecycle
    |   |-- data-services.test.ts # Planned contract substitution tests
    |   `-- data-lifecycle.test.ts # Planned reset/dispose lifecycle tests
    |-- helpers/data-contract-suite.ts # Planned reusable interface assertions
    |-- unit/data/            # Planned data unit suites
    |   |-- seed.test.ts
    |   |-- explore-repository.test.ts
    |   |-- mutations.test.ts
    |   `-- price-stream.test.ts
    `-- e2e/                  # Planned optional Playwright tests
```
