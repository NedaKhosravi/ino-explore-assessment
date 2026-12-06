# Validation quickstart

**Status**: Planning artifacts only. The repository currently has the foundation application and its two tests. The data modules, controls and tests described below are planned, not implemented or already verified.

## Setup and existing checks

Use the Node/npm prerequisites in [README.md](../../README.md). From the repository root:

```powershell
npm ci
npm run typecheck
npm run lint
npm run test
npm run build
npm run dev
```

No credentials, environment edits, backend, or Spec Kit installation are needed to run the application. During this milestone the browser still shows the foundation landing page. Stop the dev server before final production validation. `npm start` serves a completed production build.

## Planned feature validation

After implementation, these paths must exist and these commands must pass; an absent suite is not successful feature verification:

```powershell
npm run test -- tests/unit/data
npm run test -- tests/integration/data-services.test.ts tests/integration/data-lifecycle.test.ts
```

| Scenario | Procedure using public contracts/mock driver | Expected evidence |
| --- | --- | --- |
| Seeds/pages | Fresh instance, feed limit 20, follow nextCursor. Validate all resolved references. | 20 then 16 unique content IDs, null final cursor; 30 products and 8 creators. |
| Search/category | Use fixture terms unique to a caption, creator name and product title; combine with matching/nonmatching category and an unknown term. | Correct expected IDs, stable order, complete linked products, empty terminal result for no matches. |
| Cursor validation | Change criteria while reusing a cursor; supply malformed cursor and invalid limit. | validation errors; fresh criteria without cursor succeeds. |
| Cancellation/race | Abort before and during latency; schedule old/new reads with 1000/10 ms delays. | Cancellation rejects without late resolution; independent requests retain their criteria and old read may finish last. Later UI must reject obsolete results. |
| Mutations/failure | Toggle each action twice; failNext Like for content-001 while Save succeeds; queue multiple same-action calls including a failure. | Exact +/-1 counts, authoritative results, failure leaves only its own state unchanged, invocation-order results, unchanged unrelated identities. |
| Price/status | Register two price listeners and one status listener, connect, advance one 2000 ms interval, unsubscribe one listener. | One valid event per registered listener, only remaining listener receives future events, repository prices unchanged. |
| Recovery | After connection set outcomes false,false,false,true; simulate loss; advance successive 1000/2000/4000 ms delays, then retry. | Exhaustion disconnected at 7 seconds, no more scheduled recovery, explicit retry connects. |
| Ordering fixtures | Inject equal/older valid timestamps and invalid product/money/time. | Valid injected events delivered; invalid events rejected. Ordering rejection is verified later in store integration. |
| Cleanup/reset | Disconnect/dispose during recovery and advance time; reset while reads/queues are pending. | No post-disposal callbacks, zero session listeners/timers; all pending calls reject as cancelled; reset instance reproduces seeds/control sequences. |
| Replacement | Run the shared public contract assertions against mock and independent scripted substitute. | Consumer operations use only the documented interfaces, not mock state. |

Use Vitest fake timers, consume expected promise rejections before advancing time, and restore real timers after each case. Assert behavior first; instrument listener/timer counts for cleanup and object identity for mutation isolation. The complete operation/control definitions are in [contracts/data-services.md](contracts/data-services.md); fixtures/relationships are in [data-model.md](data-model.md).

## Delivery checks

Run typecheck, lint, the entire test suite and production build. Review tracked, new and staged diffs; count physical source component lines including blanks/comments and scan prohibited constructs. Follow [Git workflow](../../docs/git-workflow.md) before staging/committing and retain the Husky pre-push build gate.

Record actual commands, test counts, known limitations and AI/human review performed in README during implementation. Adapter tests do not establish optimistic UI rollback, URL/back-forward behavior, accessible ProductCard behavior, or price render isolation. Those tests and measured evidence remain required in their integration milestones. Playwright remains optional and unconfigured.
