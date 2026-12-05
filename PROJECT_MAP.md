```text
.
├── AGENTS.md                 # Primary architecture and agent rules
├── PROJECT_MAP.md           # Repository path map
├── README.md                # Project entry point and final delivery guide
├── .agents/
│   └── skills/             # Codex skills and reusable workflows
│       ├── README.md       # Installed and custom skills index
│       ├── speckit-analyze/SKILL.md      # Cross-artifact consistency checks
│       ├── speckit-checklist/SKILL.md    # Requirements quality checklists
│       ├── speckit-clarify/SKILL.md      # Specification clarification
│       ├── speckit-constitution/SKILL.md # Project principle authoring
│       ├── speckit-converge/SKILL.md     # Remaining-work assessment
│       ├── speckit-implement/SKILL.md    # Task execution
│       ├── speckit-plan/SKILL.md         # Technical planning
│       ├── speckit-specify/SKILL.md      # Feature specification
│       └── speckit-tasks/SKILL.md        # Task breakdown
├── .specify/               # Generated shared Spec Kit infrastructure
│   ├── .gitignore          # Machine-local workflow state exclusions
│   ├── init-options.json   # Initialization options and CLI version
│   ├── integration.json    # Active Codex integration settings
│   ├── integrations/
│   │   ├── codex.manifest.json   # Generated Codex file checksums
│   │   └── speckit.manifest.json # Generated shared file checksums
│   ├── memory/
│   │   ├── .constitution-template.json # Constitution template metadata
│   │   └── constitution.md # Generated template; project ratification pending
│   ├── templates/
│   │   ├── checklist-template.md    # Requirements checklist template
│   │   ├── constitution-template.md # Constitution template
│   │   ├── plan-template.md         # Technical plan template
│   │   ├── spec-template.md         # Feature specification template
│   │   └── tasks-template.md        # Task list template
│   ├── scripts/
│   │   └── powershell/
│   │       ├── check-prerequisites.ps1 # Feature artifact prerequisite checks
│   │       ├── common.ps1              # Shared workflow functions
│   │       ├── create-new-feature.ps1  # Feature directory setup
│   │       ├── markdown_sections.py    # Markdown section parsing helper
│   │       ├── resolve-template.ps1    # Template resolution
│   │       ├── setup-plan.ps1          # Plan artifact setup
│   │       └── setup-tasks.ps1         # Task artifact setup
│   └── workflows/
│       ├── workflow-registry.json # Installed workflow registry
│       └── speckit/
│           └── workflow.yml     # Bundled SDD workflow
├── docs/
│   ├── README.md            # Supplementary documentation index
│   ├── git-workflow.md      # Git workflow, milestone plan, and submission checklist
│   ├── spec-kit-workflow.md # Spec Kit setup, lifecycle, and spec checklist
│   ├── adr/                # Planned architecture decision records
│   ├── features/           # Planned supplementary feature explanations
│   └── performance/        # Planned performance notes and evidence
├── specs/                  # Planned Spec Kit feature artifacts
│   └── <feature-name>/     # Planned feature folder, with CLI-generated prefix
│       ├── spec.md         # Planned user flows, edge cases, and acceptance criteria
│       ├── plan.md         # Planned architecture, contracts, and verification design
│       └── tasks.md        # Planned atomic tasks and completion tracking
├── src/                    # Planned application source
│   ├── app/                # Planned application shell, providers, and routing
│   ├── features/
│   │   ├── explore/        # Planned feed, interactions, and price integration
│   │   └── search/         # Planned debounced search, category, and URL handling
│   ├── shared/
│   │   └── ui/             # Planned design tokens and reusable UI primitives
│   └── data/               # Planned types, repositories, seeds, and stream adapter
└── tests/                  # Planned automated verification
    ├── unit/               # Planned unit tests
    ├── integration/        # Planned integration tests
    └── e2e/                # Planned optional Playwright tests
```
