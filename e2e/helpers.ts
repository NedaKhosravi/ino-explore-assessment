import type { Locator, Page } from "@playwright/test";
import { expect } from "./fixtures";

import { expectLoaded } from "./window-helpers";

export const feedItems = (page: Page) => page.getByTestId(/^content-content-/);

export async function pauseClock(page: Page) {
  await page.clock.pauseAt(await page.evaluate(() => Date.now() + 1000));
}

export async function openExplore(page: Page) {
  await page.goto("/");
  await expectLoaded(page, 20);
  await expect(page.getByTestId('explore-list')).toHaveAttribute('data-windowed', 'true');
  await expect(page.getByTestId("price-stream-badge")).toHaveText("Live prices");
}

export async function expectCriteria(page: Page, query: string, category: string) {
  await expect(page).toHaveURL(url => url.searchParams.get("q") === query &&
    url.searchParams.get("category") === category);
  await expect(page.getByRole("searchbox", { name: "Search discoveries" })).toHaveValue(query);
  await expect(page.getByTestId(`search-category-pill-${category}`)).toHaveAttribute("aria-pressed", "true");
}

export async function toggleOptimistically(page: Page, button: Locator, other: Locator) {
  const pressed = await button.getAttribute("aria-pressed") === "true";
  const label = (await button.innerText()).replace(/\s*\d+\s*$/, "").trim();
  const count = Number((await button.innerText()).match(/\d+/)?.[0]);
  const background = await button.evaluate(element => getComputedStyle(element).backgroundColor);
  await button.click();
  // Flush Query's scheduled notification and a paint, still below 300ms latency.
  await page.clock.runFor(20);
  await expect(button).toHaveAttribute("aria-pressed", String(!pressed));
  await expect(button).toHaveText(`${label} ${count + (pressed ? -1 : 1)}`);
  await expect(button).toBeDisabled();
  await expect(other).toBeEnabled();
  expect(await button.evaluate(element => getComputedStyle(element).backgroundColor)).not.toBe(background);
  // Time is paused: these assertions run before the 300ms mock can respond.
  await page.clock.runFor(350);
  await expect(button).toBeEnabled();
  await expect(button).toHaveText(`${label} ${count + (pressed ? -1 : 1)}`);
}
