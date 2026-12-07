import { test, expect } from "./fixtures";
import { feedItems, openExplore } from "./helpers";
import { finishPagination, scrollWindow, traverseDiscoveries } from "./window-helpers";

test("windows real discoveries, traverses both ways and retains responsive parity", async ({ page }) => {
  await openExplore(page);
  await expect(page.getByTestId("explore-list")).toHaveAttribute("data-windowed", "true");
  expect(await feedItems(page).count()).toBeLessThan(20);
  await finishPagination(page);
  const seen = await traverseDiscoveries(page);
  expect(seen.size).toBe(36);
  expect(await feedItems(page).count()).toBeLessThanOrEqual(24);
  await scrollWindow(page, 0);
  await expect(page.getByTestId("content-content-001")).toBeAttached();
  const columns = await page.getByRole("listitem").evaluateAll(nodes => nodes.map(node => ({
    index: Number((node as HTMLElement).dataset.feedIndex), left: (node as HTMLElement).style.left,
  })));
  const desktop = (page.viewportSize()?.width ?? 0) >= 768;
  expect(columns.every(item => desktop ? item.index % 2 === 0 ? item.left === "0px" : item.left !== "0px" : item.left === "0px")).toBe(true);
  await page.setViewportSize({ width: desktop ? 390 : 1280, height: 844 });
  await expect(page.getByTestId("content-content-001")).toBeAttached();
  const dimensions = await page.evaluate(() => ({
    viewport: innerWidth, actual: document.documentElement.scrollWidth,
  }));
  expect(dimensions.actual).toBeLessThanOrEqual(dimensions.viewport);
});

test("measures delayed heights, preserves an anchor and keeps keyboard focus across a window", async ({ page }) => {
  await openExplore(page);
  await page.addStyleTag({ content: '[data-feed-index] > article { height: 800px; } [data-feed-index="0"] > article { height: 400px; } [data-feed-index="2"] > article { height: 1200px; }' });
  await scrollWindow(page, 3500);
  const anchor = await page.getByRole("listitem").evaluateAll(nodes => {
    const node = nodes.find(item => { const r = item.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight; }) as HTMLElement;
    return { index: Number(node.dataset.feedIndex), top: node.getBoundingClientRect().top };
  });
  const stride = (page.viewportSize()?.width ?? 0) >= 768 ? 2 : 1;
  const previous = anchor.index - stride;
  expect((await page.locator(`[data-feed-index="${previous}"]`).boundingBox())!.y).toBeLessThan(0);
  await page.addStyleTag({ content: `[data-feed-index="${previous}"] > article { height: 1500px; }` });
  const target = page.locator(`[data-feed-index="${anchor.index}"]`);
  await expect.poll(async () => Math.abs((await target.boundingBox())!.y - anchor.top)).toBeLessThanOrEqual(2);
  console.info("Browser anchor evidence", { viewport: page.viewportSize(), displacement: Math.abs((await target.boundingBox())!.y - anchor.top) });
  const overlaps = await page.getByRole("listitem").evaluateAll(nodes => {
    const columns = new Map<string, DOMRect[]>();
    for (const element of nodes) {
      const key = (element as HTMLElement).style.left;
      const rects = columns.get(key) ?? [];
      rects.push(element.getBoundingClientRect()); columns.set(key, rects);
    }
    return [...columns.values()].some(rects => rects.sort((a, b) => a.top - b.top)
      .some((rect, index, list) => index > 0 && rect.top < list[index - 1].bottom + 19));
  });
  expect(overlaps).toBe(false);
  await scrollWindow(page, 0);
  const save = page.getByTestId("save-content-001");
  await save.focus();
  await scrollWindow(page, 12000);
  await expect(save).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(page.getByTestId("like-content-002")).toBeFocused();
  await page.keyboard.press("Shift+Tab");
  await expect(save).toBeFocused();
  expect(await feedItems(page).count()).toBeLessThanOrEqual(25);
});
