import { createSeed } from "./seed";
import { createMockExploreRepository } from "./explore-repository";
import { createMockPriceStream, type StreamOptions } from "./price-stream";

export { createMockExploreReader, createMockExploreRepository } from "./explore-repository";
export type { ReaderOptions } from "./explore-repository";
export { createMockPriceStream } from "./price-stream";
export type { StreamOptions } from "./price-stream";
export type { FailureTarget, OrdinalFailure } from "./controls";

export interface MockDataOptions extends Omit<StreamOptions, "products"> {
  readonly latencyMs?: number;
}

export function createMockDataServices(options: MockDataOptions = {}) {
  const seed = createSeed();
  const source = createMockExploreRepository({ seed, latencyMs: options.latencyMs });
  const stream = createMockPriceStream({ ...options, products: seed.products });
  const controls = {
    setLatency: source.controls.setLatency,
    setLatencySequence: source.controls.setLatencySequence,
    failNext: source.controls.failNext,
    failOnCall: source.controls.failOnCall,
    setConnectionOutcomes: stream.controls.setConnectionOutcomes,
    simulateDisconnect: stream.controls.simulateDisconnect,
    emitPrice: stream.controls.emitPrice,
    reset() {
      source.controls.assertActive();
      source.reset();
      stream.controls.reset();
    },
  };
  return {
    repository: source.repository,
    priceStream: stream.client,
    controls,
    dispose() {
      stream.client.dispose();
      source.dispose();
    },
  };
}
export type MockDataServices = ReturnType<typeof createMockDataServices>;
