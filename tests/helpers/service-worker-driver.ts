import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { vi } from "vitest";

type WorkerEvent = {
  request?: Request;
  waitUntil(promise: Promise<unknown>): void;
  respondWith(promise: Promise<Response>): void;
};

export function serviceWorkerDriver() {
  const handlers = new Map<string, (event: WorkerEvent) => void>();
  const entries = new Map<string, Response>();
  const key = (request: Request | string) => typeof request === "string" ? request : request.url;
  const cache = {
    addAll: vi.fn(async (paths: string[]) => paths.forEach(path => entries.set(path, new Response(path)))),
    match: vi.fn(async (request: Request | string) => entries.get(key(request))?.clone()),
    put: vi.fn(async (request: Request, response: Response) => { entries.set(key(request), response); }),
  };
  const caches = {
    open: vi.fn(async () => cache),
    keys: vi.fn(async () => ["ino-shell-v0", "ino-shell-v1", "another-app"]),
    delete: vi.fn(async () => true),
  };
  const fetch = vi.fn<(request: Request) => Promise<Response>>();
  runInNewContext(readFileSync("public/sw.js", "utf8"), {
    self: { location: { origin: "https://ino.test" },
      addEventListener: (type: string, handler: (event: WorkerEvent) => void) => handlers.set(type, handler) },
    caches, fetch, URL,
  });
  async function lifecycle(type: string) {
    let work: Promise<unknown> | undefined;
    handlers.get(type)?.({ waitUntil: promise => { work = promise; }, respondWith: () => {} });
    await work;
  }
  function request(path: string, options: RequestInit = {}, navigate = false) {
    const request = new Request(new URL(path, "https://ino.test"), options);
    if (navigate) Object.defineProperty(request, "mode", { value: "navigate" });
    let response: Promise<Response> | undefined;
    handlers.get("fetch")?.({ request, waitUntil: () => {}, respondWith: promise => { response = promise; } });
    return response;
  }
  return { cache, caches, fetch, request, lifecycle };
}
