import type { Page } from "@playwright/test";
import { expect } from "./fixtures";
const feedItems = (page: Page) => page.getByTestId(/^content-content-/);

export async function expectLoaded(page: Page, count: number) {
  await expect(page.getByTestId("explore-list").getByRole("listitem").first())
    .toHaveAttribute("aria-setsize", String(count));
}

export async function scrollWindow(page: Page, top: number) {
  await page.evaluate(async value => {
    window.scrollTo({ top: value, behavior: "instant" });
    await new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
  }, top);
}

export async function traverseDiscoveries(page: Page) {
  const ids = new Set<string>();
  await scrollWindow(page, 0);
  let top = 0;
  for (let step = 0; step < 160; step++) {
    const current = await feedItems(page).evaluateAll(items => items.map(item => item.getAttribute("data-testid")!));
    expect(new Set(current).size).toBe(current.length);
    current.forEach(id => ids.add(id));
    const extent = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
    if (top >= extent) break;
    top = Math.min(extent, top + (page.viewportSize()?.height ?? 800) * 0.8);
    await scrollWindow(page, top);
  }
  return ids;
}

export async function finishPagination(page: Page) {
  await page.getByTestId("explore-sentinel").scrollIntoViewIfNeeded();
  await expectLoaded(page, 36);
  await page.getByTestId("feed-end").scrollIntoViewIfNeeded();
}
