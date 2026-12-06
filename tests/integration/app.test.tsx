import { StrictMode, useState } from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { useQueryClient } from "@tanstack/react-query";
import { describe, expect, it } from "vitest";
import Home from "@/app/page";
import { Providers } from "@/app/providers";
import { ExploreClient } from "@/app/explore-client";
import { createInteractionCoordinator } from "@/features/explore";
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
    const sessions: { dispose: ReturnType<typeof vi.fn>; driver: ReturnType<typeof scriptedRepository> }[] = [];
    const create = () => {
      const driver = scriptedRepository();
      const coordinator = createInteractionCoordinator();
      const dispose = vi.fn(() => { coordinator.dispose(); driver.dispose(); });
      sessions.push({ dispose, driver });
      return { repository: driver.repository, coordinator, dispose };
    };
    const view = render(<StrictMode><Providers><ExploreClient create={create} /></Providers></StrictMode>);
    await waitFor(() => expect(sessions).toHaveLength(2));
    expect(sessions[0].dispose).toHaveBeenCalledOnce();
    const current = sessions[1].driver;
    await waitFor(() => expect(current.reads.length).toBeGreaterThan(0));
    const active = current.reads.filter(read => !read.request.signal?.aborted);
    expect(active).toHaveLength(1);
    await act(async () => current.reads.forEach(read => read.result.resolve(first)));
    expect(await screen.findAllByRole("article")).toHaveLength(20);
    view.unmount();
    expect(sessions[1].dispose).toHaveBeenCalledOnce();
  });

  it("retains the query client across rerenders and isolates provider instances", () => {
    render(<StrictMode><Providers><CacheProbe /></Providers></StrictMode>);
    fireEvent.click(screen.getByTestId("cache-probe"));
    expect(screen.getByTestId("cache-probe")).toHaveTextContent("retained 1");
    render(<Providers><CacheProbe /></Providers>);
    expect(screen.getAllByTestId("cache-probe")[1]).toHaveTextContent("empty 0");
  });
});
