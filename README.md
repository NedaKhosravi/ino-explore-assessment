# Ino Explore

A Next.js App Router frontend for discovering creator content and linked products.
Feature 01 data services and feature 02 UI are implemented: shared accessible
primitives, 20-item initial feed, infinite/manual pagination, complete product
cards, and optimistic Like/Save with isolated rollback. Search/URL controls and
application live-price integration remain later milestones.

## Setup and commands

Use Node.js ^20.19.0 or >=22.12.0 and npm. Verified locally with Node 20.20.2 and
npm 11.6.1. From the repository root:

```sh
npm ci
npm run dev
```

Open http://localhost:3000. No environment file, credentials, backend service or
manual configuration is required. Installation activates Husky through prepare.

```sh
npm run typecheck
npm run lint
npm run test
npm run build
npm run start
```

Tests run once; start serves the built application on port 3000. Stop dev before
starting production on that port. Focused suites:

```sh
npm run test -- tests/unit/ui tests/unit/explore
npm run test -- tests/integration/explore-feed.test.tsx
npm run test -- tests/integration/explore-interactions.test.tsx tests/integration/explore-stability.test.tsx
npm run test -- tests/unit/data
```

## Architecture and state ownership

[PROJECT_MAP.md](PROJECT_MAP.md) lists implemented/planned paths;
[AGENTS.md](AGENTS.md) defines engineering rules. TypeScript is strict, styling
uses Tailwind v4 and shared CSS-variable tokens. The app owns adapter lifecycle;
Explore consumes public repository contracts; shared UI imports no feature/app
code and data imports no React/routing code. Replace the repository at composition
without changing UI. No runtime dependencies were added for feature 02.

| State | Owner and boundary |
| --- | --- |
| Server results, pages, products, creators and optimistic patches | TanStack Query; one stable QueryClient per provider |
| Committed search/category | Future URL composition; feed already accepts committed criteria and keys/reset cursors by them |
| Shared transient UI | Zustand when needed; no duplicate Query/URL state or new UI store in this feature |
| Local state | Media fallback, action error feedback and focus intent |
| Live prices and connection | Future dedicated normalized Zustand store; currently only the data adapter exists |

A session coordinator holds synchronization metadata (action locks, revisions,
abortable waiters), not server entities/counts. Busy subscriptions observe only
one content/action key. App effects create/dispose fresh repository/coordinator
sessions, with a readiness boundary safe under Strict Mode replay.

## Feed, products and interactions

The default feed requests 20 items then 16, preserving repository order and
first-seen IDs. IntersectionObserver and the accessible Load more button share
one request guard. Initial skeleton, empty/error/retry, continuation error and
end states are distinct; continuation failure leaves loaded articles usable.
At most one active request per cursor is allowed; cancelled attempts may restart
and only accepted results enter the cache. Cursor cycles stop automatic loading.

ProductCard visibly includes ID, title, brand, image, price, currency, category
and stock label. USD prices are integer cents: 6800 displays $68.00 USD. Stock
badges communicate meaning through text as well as color. Images load lazily,
failed images/videos have accessible fallbacks, and video has native controls
without autoplay. Next Image uses unoptimized mode for remote seed fixtures.

Like and Save immediately patch only matching cached action fields. Repeated
activation of the same item/action is disabled and synchronously guarded; the
other action/items remain usable. Success reconciles authoritative counts;
failure rolls back only captured action fields and exposes inline Retry.
Cancelled reads retain existing cache patches, and revision guards reject stale
responses even when a transport ignores cancellation. New reads wait for pending
actions; cancelled active initial reads resume at final unlock. No automatic
mutation retry or blanket per-mutation invalidation is used.

A successful focused Retry moves focus to the feed container. A focused Load more
that reaches the end moves focus to the terminal status. Controls have semantic
labels, visible focus, stable entity-based test IDs, pointer/disabled cursors and
actual disabled behavior.

## Mock services and reproducible failures

The deterministic dataset has 36 posts, 30 products, 8 creators, five categories
and three stock statuses. Records/references are frozen and internally consistent;
posts resolve creators and linked products. Images use Unsplash/Picsum/Pravatar;
video uses MDN's sample. Media availability requires network access; tests use
controlled events and never depend on external media loading.

Pages are ordered by publication descending then ID ascending. Opaque cursors
bind normalized query/category; null means completion. The repository supports
caption/creator/product search and combined categories, while their URL/UI
integration is deferred. Prices are safe integer USD cents; timestamps are
canonical UTC ISO strings with millisecond precision. Supported media is image/video.

Only composition and tests import concrete mock factories. For example:

```ts
import { createMockExploreRepository } from "@/data/mock";

const source = createMockExploreRepository({ latencyMs: 300 });
source.controls.failNext({ operation: "like", contentId: "content-001" });
source.controls.failOnCall({ operation: "feed", call: 2 });
source.controls.setLatencySequence([500, 100]);
// Inject source.repository at composition; always dispose the owned session.
source.dispose();
```

Mutation failures occur before backend commit. Controls support feed/like/save,
optional mutation content ID, setLatency, FIFO latency sequences, next/nth failure,
reset and disposal. Invocation-time snapshots make stale-response tests meaningful.
Mutation queues serialize per ID/action; successful independent actions survive
failures. Reset restores seeds and rewinds configured plans; disposal is terminal.
See [service contracts](specs/001-data-layer-and-mock-api/contracts/data-services.md).
The shipped UI has no implementation/debug control panel; committed test fixtures
reproduce all failure states without manual app configuration.

## Price stream boundary and deferred work

The data adapter supplies periodic PriceUpdate events and connected/disconnected/
reconnecting states. One producer serves listeners; default updates rotate products
every 2000ms with deterministic prices/timestamps. Reconnect waits 1/2/4 seconds
(at elapsed 1/3/7), exhausts after three failures and requires explicit retry.
Dispose clears listeners/timers; reset retains registrations but disconnects.
Factories/imports start no streams. Bundle controls support simulateDisconnect,
setConnectionOutcomes and emitPrice for deterministic tests.

The app currently starts no price stream. ProductPrice is a separate small child
with product ID and fallback cents/currency. A later feature must subscribe there
to the product's atomic Zustand entry, retain last prices on disconnect, reject
non-newer timestamps, and keep status subscribers separate. Events must not rewrite
Query data or render feeds/cards. Adapter tests do not establish that future live
render isolation; live formatting/lifecycle/selector tests remain outstanding.

## Verification, evidence and limitations

On 2026-12-06, typecheck, lint, all **118 tests across 15 files**, and production
build passed. Source checks found zero explicit any types or suppression comments;
every source component is below 200 physical lines. The host emits an existing TLS
environment warning during builds; the project does not configure that variable.

Coverage includes both actions' optimism/success/inverse/rollback, authoritative
count reconciliation, repeated/concurrent toggles, zero counts, setup/unmount
cleanup, evicted caches, stale reads and cancelled-read liveness. Feed tests cover
20+16 traversal, overlap/duplicate-only/terminal pages, cursor cycles, observer/manual
triggers, empty/error/retry, focus handoff and criteria races. Primitive/ProductCard
checks cover fields, labels, stock, price formatting, media fallback and disabled
behavior. Existing deterministic data/stream suites remain enabled.

[Explore render evidence](docs/performance/explore-reference-stability.md) records
an affected-article delta of 8 under Strict Mode and zero for all 35 unrelated
articles across optimism/success/rollback, plus unchanged item/page/product/creator
references. FeedItem memoization and stable projections/subscription callbacks
serve measured identity boundaries; primitives/cards have no blanket memoization.
[Data reference evidence](docs/performance/data-reference-stability.md) covers the
underlying services. Linear scans and no virtualization suit this 36-post catalog.
Reads briefly waiting for pending actions are a documented correctness trade-off.

Production Chrome checks at 320px and 1280px verified one/two columns, no horizontal
overflow, 44px button targets, keyboard actions/retries, focus handoff, readable
stock labels and a visible focus ring. Codex visually inspected viewport screenshots;
there were zero uncaught runtime exceptions. Temporary CDP boundary injections
exercised browser failures; the committed Vitest/RTL fixtures provide reproducible
coverage. No Playwright suite, screen-reader audit or clean-clone validation was run.

URL debounce/back/forward, application live prices, durable persistence,
authentication, checkout, profiles and future shopping features are not implemented.
Keep those requirements in their later milestones. No coverage percentage or
independent human review is claimed. Husky's pre-push build and the manual
pre-commit gates apply; see [Git workflow](docs/git-workflow.md).

## AI usage

OpenAI Codex used terminal/file tools and Spec Kit to draft/review artifacts and
implement services, UI, tests and documentation. Earlier planning included delegated
repository/official-document research; this implementation used no delegated agents.
Tests were written and observed failing before the corresponding behavior was added.
Automated checks, browser interaction checks and screenshot inspection were performed
by Codex; no independent human code review or human visual verification is claimed.
