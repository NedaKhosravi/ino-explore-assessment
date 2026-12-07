import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { ExploreFeed, createInteractionCoordinator } from "@/features/explore";
import { feedKey, defaultCriteria } from "@/features/explore/types";
import { pages, queryWrapper, scriptedRepository } from "../helpers/explore-driver";
import { resetOnline, setOnline } from "../helpers/connectivity";
import { ControlledObserver } from "../helpers/intersection-observer";

import { feedGeometry } from "../helpers/feed-geometry";
let geometry: ReturnType<typeof feedGeometry> | undefined;
afterEach(() => { resetOnline(); geometry?.restore(); geometry = undefined; vi.unstubAllGlobals(); });

it.each([false, true])("guards actions and pagination offline with measured windowing=%s", async measured => {
  if (measured) geometry = feedGeometry(390, 844);
  const { first } = await pages();
  const driver = scriptedRepository();
  const { client, Wrapper } = queryWrapper();
  const coordinator = createInteractionCoordinator();
  ControlledObserver.install();
  const view = render(<ExploreFeed repository={driver.repository} coordinator={coordinator} />, { wrapper: Wrapper });
  await waitFor(() => expect(driver.reads).toHaveLength(1));
  await act(async () => driver.reads[0].result.resolve(first));
  await waitFor(() => expect(client.isFetching()).toBe(0));
  const data = client.getQueryData(feedKey(defaultCriteria));
  act(() => setOnline(false));
  for (const action of ["like", "save"]) {
    const control = screen.getByTestId(`${action}-${first.items[0].id}`);
    expect(control).toBeDisabled();
    expect(control).toHaveClass("disabled:cursor-not-allowed");
    fireEvent.click(control);
  }
  expect(screen.getByTestId("feed-load-more")).toBeDisabled();
  expect(screen.getByTestId("feed-offline-hint")).toHaveTextContent("Connect");
  fireEvent.click(screen.getByTestId("feed-load-more"));
  act(() => ControlledObserver.deliver());
  expect(driver.likes).toHaveLength(0);
  expect(driver.saves).toHaveLength(0);
  expect(driver.reads).toHaveLength(1);
  expect(client.getQueryData(feedKey(defaultCriteria))).toBe(data);
  if (geometry) {
    geometry.scroll(18000); geometry.scroll(0);
    expect(screen.getByTestId("like-" + first.items[0].id)).toBeDisabled();
  }
  act(() => setOnline(true));
  expect(screen.getByTestId(`like-${first.items[0].id}`)).toBeEnabled();
  expect(screen.getByTestId(`save-${first.items[0].id}`)).toBeEnabled();
  fireEvent.click(screen.getByTestId("feed-load-more"));
  await waitFor(() => expect(driver.reads.length).toBeGreaterThan(1));
  view.unmount();
  coordinator.dispose();
  client.clear();
});
