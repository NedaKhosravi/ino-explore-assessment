import { act, fireEvent, render, screen } from "@testing-library/react";
import { StrictMode } from "react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { SearchControls, useSearchCriteria } from "@/features/search";
import { createNavigationDriver } from "../helpers/navigation-driver";

const navigation = createNavigationDriver();
vi.mock("next/navigation", () => ({
  useRouter: () => navigation.useRouter(),
  useSearchParams: () => navigation.useSearchParams(),
  usePathname: () => navigation.usePathname(),
}));
beforeEach(() => navigation.reset("/?q=original&category=home&keep=a#finds"));
afterEach(() => vi.useRealTimers());

function Probe() {
  const search = useSearchCriteria();
  return <>
    <SearchControls {...search} category={search.criteria.category} />
    <output data-testid="criteria">{JSON.stringify(search.criteria)}</output>
  </>;
}

it("keeps a category draft deadline and newer edits across delayed own acknowledgements", async () => {
  render(<Probe />);
  navigation.delay();
  vi.useFakeTimers();
  fireEvent.change(screen.getByTestId("search-input"), { target: { value: "draft" } });
  await act(async () => vi.advanceTimersByTimeAsync(200));
  fireEvent.change(screen.getByTestId("search-category"), { target: { value: "beauty" } });
  expect(navigation.requests[0].href).toBe("/?q=original&category=beauty&keep=a#finds");
  act(() => navigation.accept(0));
  expect(screen.getByTestId("search-input")).toHaveValue("draft");
  await act(async () => vi.advanceTimersByTimeAsync(100));
  expect(navigation.requests[1].href).toBe("/?q=draft&category=beauty&keep=a#finds");
  fireEvent.change(screen.getByTestId("search-input"), { target: { value: "newer" } });
  act(() => navigation.accept(1));
  expect(screen.getByTestId("search-input")).toHaveValue("newer");
  expect(screen.getByTestId("criteria")).toHaveTextContent('"query":"draft"');
});

it("uses the latest category intent before its own acknowledgement arrives", async () => {
  render(<Probe />);
  navigation.delay();
  vi.useFakeTimers();
  fireEvent.change(screen.getByTestId("search-input"), { target: { value: "pending" } });
  fireEvent.change(screen.getByTestId("search-category"), { target: { value: "fitness" } });
  await act(async () => vi.advanceTimersByTimeAsync(300));
  expect(navigation.requests[1].href).toBe("/?q=pending&category=fitness&keep=a#finds");
  act(() => navigation.accept(0));
  expect(screen.getByTestId("search-input")).toHaveValue("pending");
  act(() => navigation.accept(1));
  expect(screen.getByTestId("search-category")).toHaveValue("fitness");
});

it("clearing supersedes an unaccepted search even when the current URL is already empty", async () => {
  navigation.reset("/");
  render(<Probe />);
  navigation.delay();
  vi.useFakeTimers();
  fireEvent.change(screen.getByTestId("search-input"), { target: { value: "pending" } });
  await act(async () => vi.advanceTimersByTimeAsync(300));
  fireEvent.click(screen.getByTestId("search-clear"));
  expect(navigation.requests.map(request => request.href)).toEqual(["/?q=pending", "/"]);
  act(() => navigation.accept(0));
  expect(screen.getByTestId("search-input")).toHaveValue("");
  act(() => navigation.accept(1));
  await act(async () => vi.advanceTimersByTimeAsync(1000));
  expect(window.location.search).toBe("");
  expect(navigation.requests).toHaveLength(2);
});

it("popstate always restores the current URL draft, including unchanged criteria", async () => {
  render(<Probe />);
  vi.useFakeTimers();
  fireEvent.change(screen.getByTestId("search-input"), { target: { value: "discard me" } });
  act(() => navigation.history("/?q=original&category=home&keep=a#finds"));
  expect(screen.getByTestId("search-input")).toHaveValue("original");
  await act(async () => vi.advanceTimersByTimeAsync(1000));
  expect(navigation.requests).toHaveLength(0);
  act(() => navigation.history("/?q=other&category=beauty"));
  expect(screen.getByTestId("search-input")).toHaveValue("other");
  expect(screen.getByTestId("search-category")).toHaveValue("beauty");
  fireEvent.change(screen.getByTestId("search-input"), { target: { value: "discard again" } });
  act(() => navigation.history("/?q=original&category=home&keep=a#finds"));
  expect(screen.getByTestId("search-input")).toHaveValue("original");
  await act(async () => vi.advanceTimersByTimeAsync(1000));
  expect(navigation.requests).toHaveLength(0);
});

it("normalizes once without losing unrelated duplicated parameters or fragment", () => {
  navigation.reset("/?q=%20caf%C3%A9%20&q=ignored&category=bad&keep=a&keep=b#finds");
  render(<Probe />);
  expect(screen.getByTestId("search-input")).toHaveValue("café");
  expect(screen.getByTestId("search-category")).toHaveValue("");
  expect(navigation.requests).toHaveLength(1);
  expect(navigation.requests[0].href).toBe("/?q=caf%C3%A9&keep=a&keep=b#finds");
});

it("Strict Mode and final disposal release the timer and each popstate listener", async () => {
  const add = vi.spyOn(window, "addEventListener");
  const remove = vi.spyOn(window, "removeEventListener");
  vi.useFakeTimers();
  const view = render(<StrictMode><Probe /></StrictMode>);
  fireEvent.change(screen.getByTestId("search-input"), { target: { value: "discarded" } });
  view.unmount();
  await act(async () => vi.advanceTimersByTimeAsync(1000));
  expect(navigation.requests).toHaveLength(0);
  const registrations = add.mock.calls.filter(call => call[0] === "popstate");
  expect(registrations.length).toBeGreaterThan(0);
  for (const [, listener] of registrations) expect(remove).toHaveBeenCalledWith("popstate", listener);
  expect(navigation.listenerCount).toBe(0);
  expect(vi.getTimerCount()).toBe(0);
});
