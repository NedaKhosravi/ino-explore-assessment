import { expect, it } from "vitest";
import { serviceWorkerDriver } from "../../helpers/service-worker-driver";

it("precaches an independent shell and removes only its own obsolete caches", async () => {
  const driver = serviceWorkerDriver();
  await driver.lifecycle("install");
  expect(driver.cache.addAll).toHaveBeenCalledWith(expect.arrayContaining(["/offline.html", "/icons/icon-192.png"]));
  await driver.lifecycle("activate");
  expect(driver.caches.delete).toHaveBeenCalledExactlyOnceWith("ino-shell-v0");
});

it("uses network first for documents without caching HTML and falls back on failure", async () => {
  const driver = serviceWorkerDriver();
  await driver.lifecycle("install");
  driver.fetch.mockResolvedValueOnce(new Response("fresh document"));
  expect(await (await driver.request("/?q=coat", {}, true))?.text()).toBe("fresh document");
  expect(driver.cache.put).not.toHaveBeenCalled();
  driver.fetch.mockRejectedValueOnce(new Error("offline"));
  expect(await (await driver.request("/?q=coat", {}, true))?.text()).toBe("/offline.html");
  driver.fetch.mockResolvedValueOnce(new Response("unavailable", { status: 503 }));
  expect(await (await driver.request("/", {}, true))?.text()).toBe("/offline.html");
});

it("caches successful immutable assets, preserving network responses on quota errors", async () => {
  const driver = serviceWorkerDriver();
  const response = new Response("immutable code");
  Object.defineProperty(response, "type", { value: "basic" });
  driver.fetch.mockResolvedValue(response);
  const path = "/_next/static/chunks/abcdef1234.js";
  expect(await (await driver.request(path))?.text()).toBe("immutable code");
  expect(await (await driver.request(path))?.text()).toBe("immutable code");
  expect(driver.fetch).toHaveBeenCalledOnce();
  driver.cache.put.mockRejectedValueOnce(new Error("quota"));
  expect(await driver.request("/_next/static/chunks/123456789a.js")).toBe(response);
});

it("bypasses RSC, prefetch, API, non-GET, remote, HMR and dev traffic", () => {
  const driver = serviceWorkerDriver();
  for (const [path, options] of [
    ["/?_rsc=abc", {}], ["/", { headers: { RSC: "1" } }],
    ["/", { headers: { "Next-Router-Prefetch": "1" } }],
    ["/api/feed", {}], ["/", { method: "POST" }],
    ["https://media.test/image.jpg", {}], ["/_next/image?url=a", {}],
    ["/_next/webpack-hmr", {}], ["/_next/static/development/abcdef1234.js", {}],
    ["/_next/static/chunks/abcdef1234.hot-update.js", {}],
  ] as const) expect(driver.request(path, options)).toBeUndefined();
  expect(driver.fetch).not.toHaveBeenCalled();
});

it("recognizes installed Next.js base-36 production chunks including its runtime", async () => {
  const driver = serviceWorkerDriver();
  driver.fetch.mockImplementation(async () => new Response("production asset"));
  for (const name of ["06u3fo34cc4ga.js", "20ll295fm6i1h.css", "turbopack-2lihmh2pdnr2x.js"]) {
    expect(await (await driver.request(`/_next/static/chunks/${name}`))?.text()).toBe("production asset");
  }
  expect(driver.fetch).toHaveBeenCalledTimes(3);
});
