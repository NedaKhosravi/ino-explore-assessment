import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { StrictMode } from "react";
import { afterEach, expect, it, vi } from "vitest";
import { ThemeProvider } from "@/shared/ui/theme-provider";
import { ThemeToggle } from "@/shared/ui/theme-toggle";
import { themeInitScript, themeStorageKey } from "@/shared/ui/theme-init";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  localStorage.clear();
  document.documentElement.classList.remove("dark");
});

function system(initial: boolean) {
  const media = { matches: initial,
    addEventListener: vi.fn((_: string, fn: () => void) => listeners.add(fn)),
    removeEventListener: vi.fn((_: string, fn: () => void) => listeners.delete(fn)) };
  const listeners = new Set<() => void>();
  vi.stubGlobal("matchMedia", vi.fn(() => media));
  return { media, listeners, change(dark: boolean) {
    media.matches = dark;
    act(() => listeners.forEach(fn => fn()));
  } };
}
function mount() {
  return render(<StrictMode><ThemeProvider><ThemeToggle /></ThemeProvider></StrictMode>);
}
function expectTheme(dark: boolean) {
  expect(document.documentElement.classList.contains("dark")).toBe(dark);
  expect(screen.getByTestId("theme-toggle")).toHaveAttribute("aria-pressed", String(dark));
}

it.each([true, false])("bootstraps before React and follows system preference %s", dark => {
  const os = system(dark);
  window.eval(themeInitScript);
  expect(document.documentElement.classList.contains("dark")).toBe(dark);
  mount();
  expectTheme(dark);
  os.change(!dark);
  expectTheme(!dark);
  os.change(dark);
  expectTheme(dark);
  expect(localStorage.getItem(themeStorageKey)).toBeNull();
});

it.each(["light", "dark"])("gives persisted %s precedence in script and provider", saved => {
  const os = system(saved !== "dark");
  localStorage.setItem(themeStorageKey, saved);
  window.eval(themeInitScript);
  expect(document.documentElement.classList.contains("dark")).toBe(saved === "dark");
  mount();
  expectTheme(saved === "dark");
  os.change(saved === "dark");
  os.change(saved !== "dark");
  expectTheme(saved === "dark");
});

it("toggles both ways, persists across remounts and exposes accessible focus/identity", () => {
  const os = system(false);
  const view = mount();
  const toggle = screen.getByRole("button", { name: "Dark mode" });
  toggle.focus();
  expect(toggle).toHaveFocus();
  expect(toggle).toHaveClass("cursor-pointer", "focus-visible:outline-focus");
  fireEvent.click(toggle);
  expectTheme(true);
  expect(localStorage.getItem(themeStorageKey)).toBe("dark");
  os.change(true);
  os.change(false);
  expectTheme(true);
  view.unmount();
  mount();
  expectTheme(true);
  fireEvent.click(screen.getByTestId("theme-toggle"));
  expectTheme(false);
  expect(localStorage.getItem(themeStorageKey)).toBe("light");
});

it.each(["invalid", "blocked"])("falls back to the system with %s storage", mode => {
  const os = system(true);
  if (mode === "invalid") localStorage.setItem(themeStorageKey, "sepia");
  else vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => { throw new Error("blocked"); });
  window.eval(themeInitScript);
  expect(document.documentElement).toHaveClass("dark");
  mount();
  expectTheme(true);
  vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => { throw new Error("blocked"); });
  fireEvent.click(screen.getByTestId("theme-toggle"));
  expectTheme(false);
  os.change(false);
  os.change(true);
  expectTheme(false);
});

it("defaults to light without matchMedia and cleans Strict Mode listeners on unmount", () => {
  vi.stubGlobal("matchMedia", undefined);
  window.eval(themeInitScript);
  const view = mount();
  expectTheme(false);
  view.unmount();
  const os = system(true);
  const remove = vi.spyOn(window, "removeEventListener");
  const next = mount();
  expect(os.listeners.size).toBe(1);
  next.unmount();
  expect(os.listeners.size).toBe(0);
  expect(os.media.removeEventListener).toHaveBeenCalledTimes(2);
  expect(remove.mock.calls.filter(([name]) => name === "storage")).toHaveLength(2);
  os.change(false);
  expect(document.documentElement).toHaveClass("dark");
});

it("syncs other-tab choices and returns to system on removal or clear", () => {
  const os = system(false);
  mount();
  act(() => window.dispatchEvent(new StorageEvent("storage", { key: themeStorageKey, newValue: "dark" })));
  expectTheme(true);
  act(() => window.dispatchEvent(new StorageEvent("storage", { key: "other", newValue: "light" })));
  expectTheme(true);
  act(() => window.dispatchEvent(new StorageEvent("storage", { key: themeStorageKey, newValue: null })));
  expectTheme(false);
  os.change(true);
  expectTheme(true);
  act(() => window.dispatchEvent(new StorageEvent("storage", { key: null })));
  os.change(false);
  expectTheme(false);
});
