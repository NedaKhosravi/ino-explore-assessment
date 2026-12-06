import { StrictMode, useState } from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { useQueryClient } from "@tanstack/react-query";
import { describe, expect, it } from "vitest";
import Home from "@/app/page";
import { Providers } from "@/app/providers";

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
  it("renders an accessible Explore entry point through the providers", () => {
    render(<Providers><Home /></Providers>);
    expect(screen.getByRole("main")).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 1, name: "Explore" })).toBeVisible();
  });

  it("retains the query client across rerenders and isolates provider instances", () => {
    render(<StrictMode><Providers><CacheProbe /></Providers></StrictMode>);
    fireEvent.click(screen.getByTestId("cache-probe"));
    expect(screen.getByTestId("cache-probe")).toHaveTextContent("retained 1");
    render(<Providers><CacheProbe /></Providers>);
    expect(screen.getAllByTestId("cache-probe")[1]).toHaveTextContent("empty 0");
  });
});
