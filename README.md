# Ino Explore

Next.js App Router frontend for the Ino Social Commerce assessment. The foundation
application and feature 01 data layer are implemented: strict contracts, a fixed
catalog, cancellable feed retrieval, Like/Save services and a shared mock price
stream. The browser currently displays the foundation landing page; feed UI and
live-price store integration belong to subsequent milestones.

## Setup and commands

Use Node.js 20.19+ on Node 20, or Node.js 22.12+ (npm included). The scaffold was
validated with Node 20.20.2 and npm 11.6.1. From the repository root:

```sh
npm ci
npm run dev
```

Open http://localhost:3000. No environment file, credentials, backend service or
manual configuration is required. `npm install` is also supported for ordinary
local setup; `npm ci` installs the lockfile reproducibly. Installation runs
`prepare: husky` in a normal Git checkout.

```sh
npm run typecheck
npm run lint
npm run test
npm run build
npm start
```

Tests run once. `npm start` serves the production build on port 3000. For the
implemented data suites alone:

```sh
npm run test -- tests/unit/data
npm run test -- tests/integration/data-services.test.ts tests/integration/data-lifecycle.test.ts
```

## Architecture and state ownership

[PROJECT_MAP.md](PROJECT_MAP.md) lists implemented and planned paths;
[AGENTS.md](AGENTS.md) defines engineering rules. Next.js composes features in
`src/app/`; features consume shared UI and data contracts. Tailwind v4 supplies
styling. The existing provider creates a stable QueryClient per mounted provider.

| State | Owner and current boundary |
| --- | --- |
| Server results/cache/optimistic patches | TanStack Query; provider exists, feed hooks and optimistic UI are future work. |
| Committed search/category | URL; the repository accepts criteria without importing routing. URL integration is future work. |
| Shared transient UI | Zustand when needed; no duplicate Query/URL state. |
| Input drafts and local expansion | Local component state in later UI. |
| Live prices and connection state | Dedicated normalized Zustand store in the later real-time integration; adapter emits events/status without writing any UI store. |

`src/data/index.ts` exports domain/service types. Runtime errors and their guard
are available from `src/data/errors.ts`. Only composition and tests import
`src/data/mock/`. Data imports no React, routing, Query or Zustand APIs. Replace
ExploreRepository and PriceStreamClient at composition without changing consumer
components. Mock instances represent isolated simulated backend sessions.

## Catalog, feed and failure controls

The deterministic dataset has 36 posts, 30 products, 8 creators, five categories
and all three stock statuses. IDs use `content-001`, `product-001`, `creator-001`
through their corresponding totals. Prices are safe integer USD cents; 1299 means
USD 12.99. Timestamps use canonical UTC millisecond ISO strings. Posts support
image/video and resolve creators and every linked product. All exposed records
and collections are frozen. Media references use Unsplash, Picsum, Pravatar and
MDN's sample flower video; media loading needs network access. Backend behavior
and tests do not fetch these resources, and remote availability is not verified.

Default feed pages contain 20 then 16 posts, ordered by publication descending and
ID ascending. Limits 1-100 are supported. Opaque versioned cursors bind normalized
query/category; changed criteria start without a cursor, and null nextCursor means
stop. Search trims/case-folds and matches captions, creator names or product titles;
category combines using AND and matches any linked product. Every linked product
is retained even if it is outside the selected category. A page contains `items`,
`products` keyed by ID and `nextCursor`.

Reads capture immutable invocation-time snapshots and honor AbortSignal. Consumers
still need query-key isolation against obsolete responses from transports that
ignore cancellation. Mutations queue by content ID/action and return only that
action's authoritative state/count. Failures never commit data; independent Like
and Save survive each other's completion. Optimistic patches/rollback belong to
the later Query integration.

```ts
import { createMockDataServices } from "@/data/mock";

const services = createMockDataServices({ latencyMs: 100 });
services.controls.failNext({ operation: "like", contentId: "content-001" });
const results = await Promise.allSettled([
  services.repository.toggleLike("content-001"), // simulated failure
  services.repository.toggleSave("content-001"), // succeeds independently
]);
services.dispose(); // always release the owned session
```

Controls include `setLatency`, FIFO `setLatencySequence`, `failNext`, and
`failOnCall({ operation, call, contentId? })`. Operations are feed/like/save;
content-scoping applies to mutations. Valid invocations reserve latency/failure
slots synchronously, including queued calls. Invalid/pre-aborted calls consume
none. Already-reserved ordinal rules remain inactive until reset without throwing
or affecting pending calls. Reset rewinds counters and makes them eligible.

`controls.reset()` cancels pending and queued calls, restores seeds, rewinds the
latest configured plans/event sequence and leaves stream registrations intact in
disconnected state. Explicit connect resumes delivery. `dispose()` is terminal
and idempotent, clearing work and listeners; create a fresh bundle to restart.
Full semantics are in [service contracts](specs/001-data-layer-and-mock-api/contracts/data-services.md).

## Price stream lifecycle

Factories/imports start no timers. The application owner must subscribe, call
`priceStream.connect()` and dispose on cleanup outside product cards. A later
Strict Mode effect should create a fresh instance per setup and dispose that
instance per cleanup; creation during render must not start a stream.

One producer is shared across listeners. Default events arrive every 2000 ms,
rotating products by ID with per-product prices alternating seed +100/-100 cents
(clamped at zero). A fixed logical epoch plus sequence milliseconds makes events
reproducible, with strictly increasing per-product timestamps. Seed/feed prices
never change. Injection accepts valid duplicate/older events so future consumers
can test ignoring non-newer timestamps, with first accepted value winning ties.
Seed prices are fallback until that future store accepts an event; disconnection
must retain last known live prices.

Status is connected/disconnected/reconnecting. Registering status listeners does
not emit an initial value; use getStatus. Unexpected loss retries after successive
1/2/4-second delays (attempts at elapsed 1/3/7 seconds), then stops until explicit
retry/connect. Intentional disconnect cancels recovery. Unsubscribe removes one
registration; final disposal clears every listener, producer and retry timer.
Generation guards prevent late delivery after cleanup.

For deterministic recovery: connect, call
`controls.setConnectionOutcomes([false, false, false, true])`, then
`controls.simulateDisconnect()`. Three failed retries exhaust at 7 seconds;
`priceStream.retry()` consumes the remaining success. Timings and outcomes are
configurable. `controls.emitPrice(event)` injects valid events while connected.

## Verification, performance and limitations

Feature validation on 2026-12-06: typecheck, lint and all 84 tests across 7 files
passed, and `npm run build` passed. Documentation links, data-layer dependency
boundaries, prohibited source constructs and source component physical-line limits
also passed inspection. Build output included the host's pre-existing TLS environment
warning; the project does not set that environment variable.
Tests cover seed validation, pagination/search/filter/cancellation/races,
authoritative Like/Save success/failure/queues, immutable references, separate
instances, contract substitution with independent scripted adapters, stream
validation/recovery/exhaustion/reset and listener/timer disposal. Existing RTL
landing-page/provider tests remain enabled. Controlled promises/events and fake
timers make timing deterministic. No coverage percentage is claimed.

[Reference-stability evidence](docs/performance/data-reference-stability.md)
records unchanged content/product identities. The small fixed catalog uses simple
filtering and immutable targeted replacement; no memoization or new dependencies
were added. Deep freezing and O(n) scans are acceptable at this scale. The mock
cursor assumes no insertions/deletions and is not a security token. Logical event
time demonstrates ordering rather than wall-clock recency. A real transport must
provide validated data/error mapping and its own opaque cursor implementation.

Feed UI, accessible ProductCard/primitives, optimistic UI rollback, debounced URL
search/navigation, normalized price storage, per-product selectors and measured
render isolation are not implemented in this milestone. Later price displays must
subscribe by product ID, status separately, without causing feed/list/card renders;
store tests must prove unchanged entries and repeated product instances behave
correctly. Current adapter/reference tests do not establish UI render isolation.
Playwright is optional, unconfigured and not run. No browser visual or clean-clone
review is claimed by this implementation run.

ESLint prohibits explicit any types and disable comments; source TSX files have a
199-physical-line maximum. All future controls retain keyboard/ARIA, stable test
IDs, explicit pointer/disabled cursors and disabled behavior requirements. Husky's
[pre-push hook](.husky/pre-push) requires a production build; pre-commit gates
require typecheck/lint/tests and diff review. See [Git workflow](docs/git-workflow.md).

## AI usage

OpenAI Codex used terminal/file tools and the installed Spec Kit skills to draft
and review artifacts, implement data/services/tests and document outcomes. An
earlier planning step used a repository-only delegated design review. This
implementation used no delegated agents or external research. Tests were written
before their corresponding implementations and initially failed for missing
behavior; final automated checks are reported separately from feature plans.
No independent human code review or browser-based visual verification is claimed.
