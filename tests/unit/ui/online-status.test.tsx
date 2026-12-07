import { act, render, renderHook, screen } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { hydrateRoot } from "react-dom/client";
import { StrictMode } from "react";
import { afterEach, expect, it, vi } from "vitest";
import { useOnlineStatus } from "@/shared/use-online-status";
import { OfflineBanner } from "@/app/offline-banner";
import { resetOnline, setOnline } from "../../helpers/connectivity";

afterEach(() => { resetOnline(); vi.useRealTimers(); vi.restoreAllMocks(); });

it("synchronizes initial offline state, responds to events and removes listeners", () => {
  setOnline(false);
  const remove = vi.spyOn(window, "removeEventListener");
  const view = renderHook(useOnlineStatus, { wrapper: StrictMode });
  expect(view.result.current).toBe(false);
  act(() => setOnline(true));
  expect(view.result.current).toBe(true);
  act(() => setOnline(false));
  expect(view.result.current).toBe(false);
  view.unmount();
  expect(remove).toHaveBeenCalledWith("online", expect.any(Function));
  expect(remove).toHaveBeenCalledWith("offline", expect.any(Function));
});

it("hydrates the online server snapshot without mismatch, then synchronizes offline", async () => {
  function Probe() { return <p>{useOnlineStatus() ? "online" : "offline"}</p>; }
  setOnline(false);
  const container = document.createElement("div");
  container.innerHTML = renderToString(<Probe />);
  expect(container).toHaveTextContent("online");
  const errors = vi.fn();
  let root: ReturnType<typeof hydrateRoot>;
  await act(async () => { root = hydrateRoot(container, <Probe />, { onRecoverableError: errors }); });
  expect(container).toHaveTextContent("offline");
  expect(errors).not.toHaveBeenCalled();
  act(() => root.unmount());
});

it("announces loss/recovery, restarts confirmation and cleans up its dismissal timer", async () => {
  vi.useFakeTimers();
  const view = render(<StrictMode><OfflineBanner /></StrictMode>);
  expect(screen.queryByTestId("offline-banner")).not.toBeInTheDocument();
  await act(async () => setOnline(false));
  const banner = screen.getByTestId("offline-banner");
  expect(banner).toHaveAttribute("role", "status");
  expect(banner).toHaveAttribute("aria-live", "polite");
  expect(banner).toHaveTextContent("already loaded content");
  await act(async () => setOnline(true));
  expect(screen.getByTestId("online-banner")).toHaveTextContent("Back online");
  act(() => vi.advanceTimersByTime(3000));
  expect(screen.queryByTestId("online-banner")).not.toBeInTheDocument();
  await act(async () => setOnline(false));
  await act(async () => setOnline(true));
  expect(vi.getTimerCount()).toBe(1);
  view.unmount();
  expect(vi.getTimerCount()).toBe(0);
});
