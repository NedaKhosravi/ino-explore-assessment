# Technical documentation

Use [AGENTS.md](../AGENTS.md) for project rules and
[PROJECT_MAP.md](../PROJECT_MAP.md) for repository paths.

Current documentation:

- [Git workflow](git-workflow.md): branch naming, commit conventions, milestone
  sequence, PR/merge guidelines, and the clean-clone submission checklist.
- [Spec Kit workflow](spec-kit-workflow.md): initialization, feature lifecycle,
  spec requirements, and the pre-implementation checklist.

- [Data reference stability](performance/data-reference-stability.md): measured
  domain-reference assertions, performance decisions and remaining render evidence.
- [Explore reference stability](performance/explore-reference-stability.md): measured
  interaction rendering, unchanged cache references, race protection and browser checks.
- [Live price isolation](performance/price-render-isolation.md): measured price/status
  render deltas, retained references, reconnect/cleanup and production browser checks.
- [Dark mode](performance/dark-mode.md): pre-paint initialization, independent theme
  state, contrast measurements, hydration and render isolation verification.

- [Feed virtualization](performance/feed-virtualization.md): measured DOM bounds, responsive fallback, anchor/focus behavior and preserved render isolation.

Supplementary documentation areas:

- `adr/`: architecture decisions, alternatives, and consequences.
- `features/`: supplementary feature explanations; canonical Spec Kit specs,
  plans, and tasks belong in root `specs/` as mapped in PROJECT_MAP.md.
- `performance/`: render measurements, price-stream behavior, and trade-offs.

The adr/ and features/ subdirectories remain planned; performance/ now contains
the linked reference-stability evidence. Keep this index updated with links to those documents. Put deep technical
explanations here and keep normative project rules in AGENTS.md.
