import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { vi } from "vitest";
import type { ExploreFeedPage, ExploreFeedRequest, ExploreRepository, LikeResult, SaveResult } from "@/data";
import { createMockExploreRepository } from "@/data/mock";

export function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason: unknown) => void;
  const promise = new Promise<T>((yes, no) => { resolve = yes; reject = no; });
  return { promise, resolve, reject };
}

export function queryWrapper(client = new QueryClient({
  defaultOptions: { queries: { retry: false, gcTime: Infinity }, mutations: { retry: false } },
})) {
  function Wrapper({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  }
  return { client, Wrapper };
}

export async function pages() {
  const source = createMockExploreRepository({ latencyMs: 0 });
  const first = await source.repository.getExploreFeed({ limit: 20 });
  const second = await source.repository.getExploreFeed({ cursor: first.nextCursor });
  source.dispose();
  return { first, second };
}

export function scriptedRepository() {
  const reads: { request: ExploreFeedRequest; result: ReturnType<typeof deferred<ExploreFeedPage>> }[] = [];
  const likes: { id: string; result: ReturnType<typeof deferred<LikeResult>> }[] = [];
  const saves: { id: string; result: ReturnType<typeof deferred<SaveResult>> }[] = [];
  const repository: ExploreRepository = {
    getExploreFeed: vi.fn((request: ExploreFeedRequest) => {
      const result = deferred<ExploreFeedPage>();
      reads.push({ request, result });
      // Intentionally ignores cancellation to exercise consumer protection.
      return result.promise;
    }),
    toggleLike: vi.fn((id: string) => {
      const result = deferred<LikeResult>();
      likes.push({ id, result });
      return result.promise;
    }),
    toggleSave: vi.fn((id: string) => {
      const result = deferred<SaveResult>();
      saves.push({ id, result });
      return result.promise;
    }),
  };
  return { repository, reads, likes, saves, dispose() {
    const error = new DOMException("Scripted repository disposed", "AbortError");
    reads.forEach(read => read.result.reject(error));
    likes.forEach(call => call.result.reject(error));
    saves.forEach(call => call.result.reject(error));
  } };
}
