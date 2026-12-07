import { test, expect } from "./fixtures";
import { expectCriteria, feedItems, openExplore, pauseClock, toggleOptimistically } from "./helpers";

test("loads product details and appends unique discoveries", async ({ page }) => {
  await openExplore(page);
  const first = page.getByTestId("content-content-001");
  const product = first.getByRole("region", { name: "Linked product: Linen Weekend Shirt" });
  await expect(product).toHaveAttribute("data-testid", "product-content-001-product-001");
  await expect(product.getByRole("heading", { name: "Linen Weekend Shirt" })).toBeVisible();
  await expect(product.getByText("Fieldwork", { exact: true })).toBeVisible();
  await expect(product.getByRole("img", { name: "Linen Weekend Shirt", exact: true })).toBeVisible();
  await expect(product.getByTestId("price-content-001-product-001")).toContainText(/\$\d+\.\d{2} USD/);
  await expect(product.getByText("Fashion", { exact: true })).toBeVisible();
  await expect(product.getByTestId("stock-content-001-product-001")).toHaveText("In stock");
  const original = await feedItems(page).evaluateAll(items => items.map(item => item.getAttribute("data-testid")));
  await page.getByTestId("explore-sentinel").scrollIntoViewIfNeeded();
  await expect(feedItems(page)).toHaveCount(36);
  await expect(page.getByTestId("feed-end")).toBeVisible();
  const ids = await feedItems(page).evaluateAll(items => items.map(item => item.getAttribute("data-testid")));
  expect(new Set(ids).size).toBe(ids.length);
  expect(ids).toEqual(expect.arrayContaining(original));
  await expect(page.getByRole("button", { name: "Load more", exact: true })).toHaveCount(0);
});

test("Like and Save change counts and styling before their requests finish", async ({ page }) => {
  await page.clock.install();
  await openExplore(page);
  const like = page.getByTestId("like-content-002");
  const save = page.getByTestId("save-content-002");
  await like.scrollIntoViewIfNeeded();
  await pauseClock(page);
  await toggleOptimistically(page, like, save);
  await toggleOptimistically(page, save, like);
  // Also cover decrementing the active controls without losing either action.
  await toggleOptimistically(page, like, save);
  await toggleOptimistically(page, save, like);
});

test("search/category survive reload and empty results clear UI and URL", async ({ page }) => {
  await openExplore(page);
  const search = page.getByRole("searchbox", { name: "Search discoveries" });
  await search.fill("linen");
  await expect(page).toHaveURL(url => url.searchParams.get("q") === "linen");
  await page.getByTestId("search-category-pill-fashion").click();
  await expectCriteria(page, "linen", "fashion");
  await expect(feedItems(page)).toHaveCount(2);
  await page.reload();
  await expectCriteria(page, "linen", "fashion");
  await expect(feedItems(page)).toHaveCount(2);
  await search.fill("no-matching-discovery-xyz");
  await expectCriteria(page, "no-matching-discovery-xyz", "fashion");
  const empty = page.getByTestId("search-empty");
  await expect(empty).toBeVisible();
  await expect(feedItems(page)).toHaveCount(0);
  expect(await empty.evaluate(element => getComputedStyle(element).textAlign)).toBe("center");
  const bounds = await empty.boundingBox();
  const feedBounds = await page.getByTestId("explore-feed").boundingBox();
  expect(bounds).not.toBeNull();
  expect(feedBounds).not.toBeNull();
  expect(Math.abs((bounds!.x + bounds!.width / 2) - (feedBounds!.x + feedBounds!.width / 2))).toBeLessThan(2);
  await page.getByRole("button", { name: "Clear filters", exact: true }).click();
  await expect(page).toHaveURL(url => url.search === "");
  await expect(search).toHaveValue("");
  await expect(page.getByTestId("search-category-pill-all")).toHaveAttribute("aria-pressed", "true");
  await expect(feedItems(page)).toHaveCount(20);
});

test("live prices change currency values while retaining the feed DOM", async ({ page }) => {
  await page.clock.install();
  await openExplore(page);
  await pauseClock(page);
  const feed = await page.getByTestId("explore-list").elementHandle();
  const item = await page.getByTestId("content-content-001").elementHandle();
  const prices = page.getByTestId(/^price-content-/);
  const amounts = () => prices.evaluateAll(nodes => nodes.map(node => node.textContent?.match(/\$[\d,.]+ USD/)?.[0]));
  const before = await amounts();
  expect(before.every(amount => amount !== undefined)).toBe(true);
  // Compare amounts, so cue text/expiry cannot create a false positive.
  await page.clock.runFor(2000);
  await expect.poll(amounts).not.toEqual(before);
  expect(await feed?.evaluate(node => node.isConnected)).toBe(true);
  expect(await item?.evaluate(node => node.isConnected)).toBe(true);
  await expect(feedItems(page)).toHaveCount(20);
  await expect(page.getByTestId("price-stream-badge")).toHaveText("Live prices");
  await expect(page).toHaveURL("/");
});

test("dark mode persists through a full reload without hydration errors", async ({ page }) => {
  await openExplore(page);
  const toggle = page.getByTestId("theme-toggle");
  await expect(toggle).toHaveAttribute("aria-pressed", "false");
  await toggle.click();
  await expect(page.getByRole("document")).toHaveClass(/\bdark\b/);
  await expect(toggle).toHaveAttribute("aria-pressed", "true");
  await page.reload();
  await expect(feedItems(page)).toHaveCount(20);
  await expect(page.getByRole("document")).toHaveClass(/\bdark\b/);
  await expect(toggle).toHaveAttribute("aria-pressed", "true");
});

test("the feed has no horizontal overflow before or after pagination", async ({ page }) => {
  await openExplore(page);
  const overflow = () => page.evaluate(() => ({
    viewport: window.innerWidth,
    root: document.documentElement.scrollWidth,
    body: document.body.scrollWidth,
  }));
  const initial = await overflow();
  expect(initial.root).toBeLessThanOrEqual(initial.viewport);
  expect(initial.body).toBeLessThanOrEqual(initial.viewport);
  await page.getByTestId("explore-sentinel").scrollIntoViewIfNeeded();
  await expect(feedItems(page)).toHaveCount(36);
  const appended = await overflow();
  expect(appended.root).toBeLessThanOrEqual(appended.viewport);
  expect(appended.body).toBeLessThanOrEqual(appended.viewport);
});
