import { act } from "@testing-library/react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, expect, it, vi } from "vitest";
import { ThemeProvider } from "@/shared/ui/theme-provider";
import { ThemeToggle } from "@/shared/ui/theme-toggle";
import { themeInitScript, themeStorageKey } from "@/shared/ui/theme-init";

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  localStorage.clear();
  document.documentElement.classList.remove("dark");
});

it("hydrates server toggle markup unchanged after the dark bootstrap without recoveries", async () => {
  vi.stubGlobal("matchMedia", () => ({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() }));
  const content = <ThemeProvider><ThemeToggle /></ThemeProvider>;
  const container = document.createElement("div");
  container.innerHTML = renderToString(content);
  const button = container.querySelector("button");
  expect(button).toHaveAttribute("aria-pressed", "false");
  localStorage.setItem(themeStorageKey, "dark");
  window.eval(themeInitScript);
  expect(document.documentElement).toHaveClass("dark");
  const recovered = vi.fn();
  const error = vi.spyOn(console, "error");
  const root = hydrateRoot(container, content, { onRecoverableError: recovered });
  await act(async () => {});
  expect(container.querySelector("button")).toBe(button);
  expect(button).toHaveAttribute("aria-pressed", "true");
  expect(recovered).not.toHaveBeenCalled();
  expect(error).not.toHaveBeenCalled();
  act(() => root.unmount());
});
