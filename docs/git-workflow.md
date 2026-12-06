# Git workflow and submission checklist

[AGENTS.md](../AGENTS.md) defines the mandatory rules. Use
[PROJECT_MAP.md](../PROJECT_MAP.md) for repository paths. Follow GitHub Flow:
branch from current `main`, make focused verified commits, open a pull request,
review and merge a complete milestone, then remove its branch.

## Branch naming

Use `<type>/<short-kebab-case-purpose>` with one of `chore`, `feat`, `perf`,
`fix`, `test`, or `docs`. Keep branches short-lived and scoped to one milestone
or focused correction. For example, use `fix/search-stale-response` for a bug,
`perf/price-render-isolation` for measured optimization, and
`docs/git-workflow` for these workflow documents.

Start each milestone from the latest merged `main`; merge prerequisites before
starting dependent milestones. Do not mix unrelated work or commit incomplete
work directly to `main`. `main` must stay clean, buildable, type-safe, and passing
all tests. Only merge completed, reviewed work through a PR.

## Commit format and verification

Use `<type>(<scope>): <concise imperative description>` for every commit.
The scope is required and identifies the affected area, such as `setup`, `data`,
`ui`, `explore`, `interactions`, `search`, `prices`, or `docs`. Use lowercase
types/scopes and an imperative description such as “add”, “isolate”, or “prevent”.
Allowed types are `chore`, `feat`, `perf`, `fix`, `test`, and `docs`.
Messages such as `wip`, `fix`, `update`, and `changes` are prohibited, including
when they are used as vague descriptions after an otherwise valid prefix.

Before staging or committing:

1. Review `git status --short`, `git diff`, and `git diff --cached`. Untracked files
   are absent from ordinary diffs: read them in full or inspect them with
   `git diff --no-index -- /dev/null <path>` in a compatible shell before staging.
2. Verify changed source component files contain fewer than 200 physical lines
   (199 maximum, counting comments and blank lines). Inspect changed source for
   explicit `any` types and `eslint-disable` comments; both are prohibited.
3. Run and pass the project's `typecheck`, `lint`, and `test` scripts using the
   committed package manager. Tests must finish in a non-watch mode. Once npm
   is selected, the commands are `npm run typecheck`, `npm run lint`, and
   `npm run test`; configure `test` to run Vitest once.
4. Fix failures and rerun affected checks. Stage only the intended logical change,
   review the staged diff and `git diff --cached --check`, and commit with the
   required format. Any subsequent edit requires renewed review and verification.

Missing scripts or failing checks block commits, including documentation-only commits.
Do not add no-op scripts, skip checks, or describe missing checks as passing.

## Automated pre-push build gate

Husky is installed as a development dependency. `npm install` (or `npm ci`) runs
`prepare: husky`, configuring Git to use `.husky/_`. The tracked
`.husky/pre-push` hook runs `npm run build` before every push, and a nonzero exit
blocks the push. The hook must use LF line endings and be executable on POSIX
systems. Windows Git uses Husky's executable shell wrapper. When staging the
hook for its first commit, preserve executable mode with
`git update-index --chmod=+x .husky/pre-push` and verify mode `100755` in the
staged diff. This setup task leaves all files unstaged as requested.

The default Husky pre-commit sample is removed. The mandatory manual pre-commit
checks above still apply. The build hook supplements those checks; it does not
run typecheck, lint, or tests separately. Do not bypass hooks when pushing.
This is local enforcement; GitHub branch protection remains a separate setup.

## Recommended milestone sequence

These 11 milestones fit the 10-hour engineering window. Each row proposes one
atomic commit on a dedicated branch; split it further only for distinct logical
changes, with every resulting commit passing the gate. Add tests alongside each
feature; the testing milestone closes cross-feature gaps.

| Order | Branch | Suggested commit | Completed scope |
| --- | --- | --- | --- |
| 1 | `chore/project-setup` | `chore(setup): configure the application and verification scripts` | Framework, strict TypeScript, Tailwind, Query/Zustand providers, lint, test runner, package manager, lockfile, and working checks. |
| 2 | `feat/data-layer-and-mock-api` | `feat(data): add typed repositories and deterministic mock data` | Swappable contracts, seed minimums, pagination, latency, failures, and contract tests. |
| 3 | `feat/design-system` | `feat(ui): add accessible design tokens and primitives` | Tokens, Button, Input, Badge, Spinner, Skeleton, cursor states, test IDs, and component tests. |
| 4 | `feat/explore-feed` | `feat(explore): render paginated content and product cards` | Initial 20 items, deduplication, responsive layout, ProductCard, loading/empty/error/retry states, and tests. |
| 5 | `feat/interactions-optimistic-ui` | `feat(interactions): add optimistic like and save with rollback` | Immutable cache patches, concurrency policy, reconciliation, rollback tests, and unaffected-item stability. |
| 6 | `feat/search-and-url-sync` | `feat(search): synchronize debounced filters with the URL` | Caption/creator/product search, category, navigation, cancellation, stale-response prevention, and tests. |
| 7 | `feat/realtime-price-stream` | `feat(prices): add isolated live prices and reconnect handling` | Stream adapter, normalized store, per-product selectors, cleanup, connection states, and tests. |
| 8 | `perf/price-render-isolation` | `perf(prices): preserve unaffected render boundaries` | Measured render isolation, reference checks, justified optimization, and performance notes. |
| 9 | `test/unit-and-integration` | `test(explore): cover cross-feature failure and lifecycle cases` | Remaining rollback, racing requests, reconnect/unmount, ProductCard, and keyboard coverage; optional E2E. |
| 10 | `docs/readme-and-architecture` | `docs(project): explain setup architecture and engineering decisions` | Exact reviewer commands, state ownership, ADRs, trade-offs, limitations, and transparent AI usage. |
| 11 | `chore/submission-validation` | `chore(delivery): record clean-clone validation results` | Fresh-clone verification and documented outcomes for the final candidate. |

A milestone must contain a real change: if isolation already meets requirements,
use milestone 8 to record measured evidence with `docs(performance): record price
render isolation evidence` instead of adding unnecessary memoization. Validation
records should identify the checked commit; recheck the final merged candidate.
Historical commits are not rewritten to retrofit these newly introduced rules.

## Pull requests and merging

- Target `main` and use a descriptive PR title in the same commit format, especially
  when it becomes a squash commit message. Keep the diff limited to one milestone.
- Describe the problem, resulting behavior, architecture/state implications, exact
  validation commands and outcomes, and known limitations. Include screenshots
  for visible UI changes and render evidence for performance claims.
- Review the full diff and obtain review where available. Resolve feedback before
  merging; do not claim independent review when none occurred.
- Update the branch against current `main`, resolve conflicts, and rerun checks
  against the final merge candidate. Require passing typecheck, lint, tests, and
  production build. Configure branch protection and required checks on GitHub
  when available; this document does not itself configure server enforcement.
- Squash a single milestone into one atomic Conventional Commit, or retain several
  independently passing, focused Conventional Commits. Avoid extra merge commits
  with default messages that violate the required format. Do not squash unrelated
  milestones together or force-push shared `main`.
- After merging, confirm `main` passes checks, delete the merged milestone branch,
  and start the next branch from updated `main`.

## Zero-config clean-clone checklist

Run this checklist from a fresh clone of the submission candidate, outside the
working checkout, using only committed files and the documented prerequisites.

- [ ] README states the supported Node version, chosen package manager/version,
      and exact install, development, production, and verification commands.
- [ ] Commit one matching lockfile. Install with its frozen mode (for npm,
      `npm ci`) without locally copied dependencies, caches, or configuration.
- [ ] Mock mode starts by default without credentials, private services, manual
      environment edits, migrations, or custom reviewer configuration. Commit
      required framework, TypeScript, Tailwind, lint, test, and routing settings.
- [ ] Run and pass `typecheck`, `lint`, and non-watch `test` scripts. Run and pass
      the production build and launch the built application using README commands.
- [ ] Verify the seed minimums, initial feed, pagination/deduplication, ProductCard,
      skeletons, empty results, retry, and mobile/keyboard interactions.
- [ ] Verify Like/Save success and rollback with reproducible mock failures.
- [ ] Verify combined search/category, debounce, out-of-order responses, direct
      URL loading, reload, and browser back/forward navigation.
- [ ] Verify live price isolation, unchanged-item reference stability, disconnect,
      reconnect, and cleanup, with automated tests and recorded render evidence.
- [ ] If Playwright is included, document browser installation and run its suite;
      otherwise identify E2E as optional and not performed.
- [ ] Check component line limits, prohibited constructs, committed file paths,
      documentation links, and absence of secrets, dependencies, and build artifacts.
- [ ] Record actual commands/outcomes, candidate commit, limitations, performance
      trade-offs, and AI usage in delivery documentation. Keep the final README
      aligned with the checklist in AGENTS.md.
- [ ] Confirm `git status --short` is empty after validation, inspect
      `git log --oneline` for a clear atomic history, and verify final `main` checks
      after merge before submitting the repository URL and candidate commit.
