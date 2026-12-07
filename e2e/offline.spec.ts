import { test, expect } from "./fixtures";
import { openExplore } from "./helpers";

import { expectLoaded, scrollWindow } from "./window-helpers";

test("pauses actions/prices offline and recovers without discarding loaded content", async ({ page, context }) => {
  await openExplore(page);
  const first = page.getByTestId("content-content-001");
  const originalCaption = await first.locator("p").first().innerText();
  await context.setOffline(true);
  await expect(page.getByTestId("offline-banner")).toBeVisible();
  await expect(page.getByTestId("offline-banner")).toHaveAttribute("role", "status");
  await expect(page.getByTestId("like-content-001")).toBeDisabled();
  await expect(page.getByTestId("save-content-001")).toBeDisabled();
  await expect(page.getByTestId("price-stream-retry")).toBeDisabled();
  await expect(page.getByTestId("price-stream-badge")).toHaveText("Prices disconnected");
  await page.getByTestId("feed-load-more").scrollIntoViewIfNeeded();
  await expect(page.getByTestId("feed-load-more")).toBeDisabled();
  await expectLoaded(page, 20);
  await scrollWindow(page, 0);
  await context.setOffline(false);
  await expect(page.getByTestId("online-banner")).toHaveText(/Back online/);
  await expect(page.getByTestId("offline-banner")).toHaveCount(0);
  await expect(page.getByTestId("price-stream-badge")).toHaveText("Live prices");
  await expect(page.getByTestId("like-content-001")).toBeEnabled();
  await expect(page.getByTestId("save-content-001")).toBeEnabled();
  await expect(first.locator("p").first()).toHaveText(originalCaption);
  await expect(page.getByTestId("online-banner")).toHaveCount(0);
});

test("serves install metadata and skips worker registration in development", async ({ page, request }) => {
  await openExplore(page);
  const response = await request.get("/manifest.webmanifest");
  expect(response.ok()).toBe(true);
  expect(await response.json()).toMatchObject({ name: "Ino Explore", display: "standalone", start_url: "/" });
  await expect(page.locator('link[rel="manifest"]')).toHaveAttribute("href", "/manifest.webmanifest");
  await expect(page.locator('link[rel="apple-touch-icon"]')).toHaveAttribute("href", "/icons/apple-touch-icon.png");
  const worker = await request.get("/sw.js");
  expect(worker.headers()["cache-control"]).toContain("no-store");
  expect(await page.evaluate(async () => (await navigator.serviceWorker.getRegistrations()).length)).toBe(0);
});
