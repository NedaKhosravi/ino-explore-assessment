import { act, renderHook } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { useSearchDraft } from "@/features/search/use-search-draft";

afterEach(() => vi.useRealTimers());

it("keeps edits immediate and requests only the final draft at 300 ms", () => {
  vi.useFakeTimers();
  const commit = vi.fn();
  const { result } = renderHook(() => useSearchDraft("initial"));
  act(() => result.current.change("s", commit));
  expect(result.current.draft).toBe("s");
  act(() => vi.advanceTimersByTime(200));
  act(() => result.current.change("studio", commit));
  act(() => vi.advanceTimersByTime(299));
  expect(commit).not.toHaveBeenCalled();
  act(() => vi.advanceTimersByTime(1));
  expect(commit).toHaveBeenCalledExactlyOnceWith("studio");
});

it("retains its deadline through rerenders and uses current category intent", () => {
  vi.useFakeTimers();
  let category = "home";
  const commit = vi.fn(() => category);
  const { result, rerender } = renderHook(() => useSearchDraft(""));
  act(() => result.current.change("studio", commit));
  act(() => vi.advanceTimersByTime(200));
  category = "beauty";
  rerender();
  act(() => vi.advanceTimersByTime(100));
  expect(commit).toHaveReturnedWith("beauty");
});

it("restoration and disposal invalidate pending callbacks", () => {
  vi.useFakeTimers();
  const commit = vi.fn();
  const { result, unmount } = renderHook(() => useSearchDraft(""));
  act(() => result.current.change("discarded", commit));
  act(() => result.current.restore("history"));
  expect(result.current.draft).toBe("history");
  act(() => vi.advanceTimersByTime(300));
  expect(commit).not.toHaveBeenCalled();
  act(() => result.current.change("also discarded", commit));
  unmount();
  vi.advanceTimersByTime(300);
  expect(commit).not.toHaveBeenCalled();
  expect(vi.getTimerCount()).toBe(0);
});
