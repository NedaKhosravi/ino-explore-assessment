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
|-- specs/                    # Planned feature artifacts
|   `-- <feature-name>/       # Retain CLI-generated numeric prefixes
|       |-- spec.md           # Planned flows and acceptance criteria
|       |-- plan.md           # Planned architecture and verification
|       `-- tasks.md          # Planned ordered atomic tasks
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
|   `-- data/.gitkeep         # Reserved contracts, mocks, seeds, stream
`-- tests/
    |-- setup.ts              # jest-dom matchers and RTL cleanup
    |-- integration/
    |   `-- app.test.tsx      # Landing page and Query client lifecycle
    |-- unit/                 # Planned unit tests
    `-- e2e/                  # Planned optional Playwright tests
```
