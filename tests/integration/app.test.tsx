import { StrictMode, useState } from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { useQueryClient } from "@tanstack/react-query";
import { describe, expect, it } from "vitest";
import Home from "@/app/page";
import { Providers } from "@/app/providers";
import { ExploreClient } from "@/app/explore-client";
import { createInteractionCoordinator, createPriceStore } from "@/features/explore";
import { priceEvent, priceStreamDriver } from "../helpers/price-stream-driver";
import { pages, scriptedRepository } from "../helpers/explore-driver";
import { act, waitFor } from "@testing-library/react";
import { vi } from "vitest";
import { createNavigationDriver } from "../helpers/navigation-driver";

const navigation = createNavigationDriver();
vi.mock("next/navigation", () => ({
  useRouter: () => navigation.useRouter(),
  useSearchParams: () => navigation.useSearchParams(),
  usePathname: () => navigation.usePathname(),
}));

function CacheProbe() {
  const client = useQueryClient();
  const [renders, setRenders] = useState(0);

  return (
    <button
      className="cursor-pointer disabled:cursor-not-allowed"
      data-testid="cache-probe"
      onClick={() => {
        client.setQueryData(["probe"], "retained");
        setRenders(renders + 1);
      }}
    >
      {client.getQueryData<string>(["probe"]) ?? "empty"} {renders}
    </button>
  );
}

describe("application foundation", () => {
  it("renders an accessible Explore entry point through the providers", async () => {
    render(<Providers><Home /></Providers>);
    expect(screen.getByRole("main")).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 1, name: "Explore" })).toBeVisible();
    await screen.findByTestId("explore-feed");
  });

  it("disposes replay sessions, accepts one page and releases the final session", async () => {
    const { first } = await pages();
    const sessions: { dispose: ReturnType<typeof vi.fn>; driver: ReturnType<typeof scriptedRepository>;
      stream: ReturnType<typeof priceStreamDriver>; store: ReturnType<typeof createPriceStore> }[] = [];
    const create = () => {
      const driver = scriptedRepository();
      const coordinator = createInteractionCoordinator();
      const stream = priceStreamDriver();
      const store = createPriceStore();
      const dispose = vi.fn(() => { stream.client.dispose(); coordinator.dispose(); driver.dispose(); });
      sessions.push({ dispose, driver, stream, store });
      return { repository: driver.repository, coordinator, dispose, priceStream: stream.client, priceStore: store };
    };
    const view = render(<StrictMode><Providers><ExploreClient create={create} /></Providers></StrictMode>);
    await waitFor(() => expect(sessions).toHaveLength(2));
    expect(sessions[0].dispose).toHaveBeenCalledOnce();
    expect(sessions[0].stream.client.dispose).toHaveBeenCalledOnce();
    const current = sessions[1].driver;
    await waitFor(() => expect(current.reads.length).toBeGreaterThan(0));
    const active = current.reads.filter(read => !read.request.signal?.aborted);
    expect(active).toHaveLength(1);
    await act(async () => current.reads.forEach(read => read.result.resolve(first)));
    expect(await screen.findAllByRole("article")).toHaveLength(20);
    const productId = first.items[0].productIds[0];
    act(() => sessions[1].stream.emit(priceEvent(productId, 1200, 100)));
    expect(sessions[1].store.getState().prices[productId]?.price).toBe(1200);
    view.unmount();
    expect(sessions[1].dispose).toHaveBeenCalledOnce();
    expect(sessions[1].stream.listenerCount()).toBe(0);
    const stopped = sessions[1].store.getState();
    act(() => sessions[1].stream.capturedPrices.forEach(listener => listener(priceEvent(productId, 9999, 200))));
    expect(sessions[1].store.getState()).toBe(stopped);
    const fresh = render(<Providers><ExploreClient create={create} /></Providers>);
    await waitFor(() => expect(sessions).toHaveLength(3));
    await waitFor(() => expect(sessions[2].stream.listenerCount()).toBe(2));
    act(() => sessions[2].stream.emit(priceEvent(productId, 800, 1)));
    expect(sessions[2].store.getState().prices[productId]?.price).toBe(800);
    expect(sessions[1].store.getState()).toBe(stopped);
    fresh.unmount();
    expect(sessions[2].dispose).toHaveBeenCalledOnce();
  });

  it("retains the query client across rerenders and isolates provider instances", () => {
    render(<StrictMode><Providers><CacheProbe /></Providers></StrictMode>);
    fireEvent.click(screen.getByTestId("cache-probe"));
    expect(screen.getByTestId("cache-probe")).toHaveTextContent("retained 1");
    render(<Providers><CacheProbe /></Providers>);
    expect(screen.getAllByTestId("cache-probe")[1]).toHaveTextContent("empty 0");
  });
});
