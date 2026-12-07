import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import manifest from "@/app/manifest";
import { metadata, viewport } from "@/app/layout";

it("defines standalone identity, token colors, icons and Apple/viewport metadata", () => {
  const value = manifest();
  expect(value).toMatchObject({ name: "Ino Explore", short_name: "Ino", start_url: "/",
    display: "standalone", background_color: "#f5f4f0", theme_color: "#f5f4f0" });
  expect(value.description).toBeTruthy();
  const tokens = readFileSync("src/shared/ui/tokens.css", "utf8");
  expect(tokens).toContain(`--canvas: ${value.background_color}`);
  for (const icon of value.icons ?? []) {
    const bytes = readFileSync(`public${icon.src}`);
    if (icon.type === "image/png") {
      expect(bytes.subarray(0, 8).toString("hex")).toBe("89504e470d0a1a0a");
      expect(`${bytes.readUInt32BE(16)}x${bytes.readUInt32BE(20)}`).toBe(icon.sizes);
    } else expect(bytes.toString()).toContain('<svg xmlns="http://www.w3.org/2000/svg"');
  }
  const apple = readFileSync("public/icons/apple-touch-icon.png");
  expect(apple.readUInt32BE(16)).toBe(180);
  expect(apple.readUInt32BE(20)).toBe(180);
  expect(metadata.appleWebApp).toMatchObject({ capable: true, title: "Ino Explore" });
  expect(metadata.icons).toMatchObject({ apple: [{ url: "/icons/apple-touch-icon.png" }] });
  expect(viewport.themeColor).toEqual([
    { media: "(prefers-color-scheme: light)", color: "#f5f4f0" },
    { media: "(prefers-color-scheme: dark)", color: "#101715" },
  ]);
  expect(tokens).toContain("--canvas: #101715");
});
