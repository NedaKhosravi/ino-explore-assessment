import { test as base, expect } from "@playwright/test";

// Every journey gets a fresh context and a guard installed before navigation.
export const test = base.extend<{ browserHealth: void }>({
  browserHealth: [async ({ page }, use) => {
    const errors: string[] = [];
    page.on("console", message => {
      if (message.type() === "error") errors.push(`console: ${message.text()}`);
    });
    page.on("pageerror", error => errors.push(`page: ${error.message}`));

    // Test the app, not third-party fixture CDNs. Preserve URLs/alt text/layout.
    await page.route(/^https:\/\/(images\.unsplash\.com|i\.pravatar\.cc|picsum\.photos)\//, route =>
      route.fulfill({ contentType: "image/svg+xml", body:
        '<svg xmlns="http://www.w3.org/2000/svg" width="800" height="1000"><rect width="100%" height="100%" fill="#d5ded8"/></svg>',
      }));
    await use();
    expect(errors, "No console, hydration or uncaught page errors").toEqual([]);
  }, { auto: true }],
});

export { expect };
