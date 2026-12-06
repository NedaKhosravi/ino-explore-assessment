import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import { Media } from "@/shared/ui/media";

it("lazily renders alternatives, falls back on failure, and resets for a new source", () => {
  const view = render(<Media src="https://example.com/a.jpg" alt="Linen shirt" data-testid="photo" />);
  expect(screen.getByAltText("Linen shirt")).toHaveAttribute("loading", "lazy");
  fireEvent.error(screen.getByAltText("Linen shirt"));
  expect(screen.getByRole("img", { name: "Linen shirt — image unavailable" })).toBeVisible();
  view.rerender(<Media src="https://example.com/b.jpg" alt="New shirt" data-testid="photo" />);
  expect(screen.getByAltText("New shirt")).toHaveAttribute("src", "https://example.com/b.jpg");
});
