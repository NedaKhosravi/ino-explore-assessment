# Ino Social Commerce Constitution

## Core Principles

### I. Layered architecture and explicit contracts

AGENTS.md is the normative authority. Use Next.js App Router, strict TypeScript,
React, and Tailwind CSS. The app composes features; features consume shared UI
and data contracts. Shared UI cannot import app or feature code; data cannot
import React UI or routing. Swap mocks and stream adapters at composition
boundaries. Feature internals cannot depend on other feature internals.

### II. Small, typed, accessible components

Source component files must contain at most 199 physical lines, including blanks
and comments. Explicit `any` types and `eslint-disable` comments are prohibited.
Use typed contracts and narrow unknown boundary values. Interactive elements,
feed items, and product cards require stable `data-testid` values using entity IDs.
Use semantic keyboard controls, visible focus, labels, meaningful ARIA, toggle
state, media alternatives, readable contrast, and mobile touch targets. Controls
require `cursor-pointer`; disabled controls require actual disabled behavior and
overriding `cursor-not-allowed`. Effects must be safe under Strict Mode.

### III. State has one owner

TanStack Query owns server data, lifecycle, cached pages, and optimistic patches.
The URL owns committed shareable search/category state; input drafts stay local.
Zustand owns genuinely shared transient UI state and a separate normalized live
price store. Do not duplicate Query or URL state. Query keys include committed
criteria; debounce URL commits, reset pagination, propagate abort signals, and
isolate late responses even when transport cancellation is ignored.

### IV. Isolated updates and deterministic lifecycle

Price events update only the affected product entry atomically, retaining other
references and ignoring duplicate/older timestamps under a documented policy.
Only the smallest price display subscribes by product ID. Price events must not
rewrite Query data or render feeds/cards. Connection subscribers stay separate.
Use a shared stream outside product cards, bounded reconnect/backoff, explicit
retry after exhaustion, retained fallback/last prices, and complete timer/listener
cleanup. Justify memoization at concrete boundaries and record render/reference
evidence. Optimistic Like/Save mutations patch only affected fields, reconcile
authoritative responses, and roll back without erasing independent updates.
Define and test repeated-toggle concurrency.

### V. Verifiable delivery within scope

Use deterministic mock services with resolvable references, required seed minimums,
predictable pagination, abort support, and reproducible failures/disconnections.
Vitest and React Testing Library must verify optimistic success/rollback,
concurrency, debounced search/category/URL navigation and races, price isolation,
reconnect/cleanup, and accessible ProductCard behavior as those features land.
Use controlled promises/events and fake timers. Record actual checks, limitations,
performance decisions, and AI assistance honestly within the 10-hour window.

## Engineering Constraints

Keep PROJECT_MAP.md current, feature artifacts in root `specs/`, shared Spec Kit
infrastructure in `.specify/`, and detailed decisions/evidence in `docs/`.
Reviewers must run without manual environment configuration. Future shopping,
chat, profile, and dashboard features remain outside this assessment scope.
Setup provides tooling and a landing page; feed, seed data, mutations, filters,
and real-time features remain future work.

## Development Workflow and Quality Gates

Use short-lived GitHub Flow branches and scoped Conventional Commits. Never
commit incomplete work directly to main. Before major feature implementation,
review this constitution and prepare spec.md, plan.md, and dependency-ordered
tasks.md. Routine setup needs no new spec under AGENTS.md. Mark tasks complete
only after verification. Before staging/committing, review changed/new/staged
files for source constraints and pass typecheck, lint, and tests. Missing scripts
block commits. Husky runs the full production build before every push. Delivery
requires a production build and truthful reporting; no gates may be bypassed.

## Governance

AGENTS.md takes precedence; resolve conflicts before implementing affected work.
Amend this single constitution alongside changed requirements, explain material
changes in review, and review dependent plans for alignment. Use semantic
versioning: major for incompatible governance changes, minor for new principles,
patch for clarifications. Review compliance for every feature and delivery.

**Version**: 1.0.0 | **Ratified**: 2026-12-06 | **Last Amended**: 2026-12-06
