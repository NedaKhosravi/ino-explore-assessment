import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { Badge } from "@/shared/ui/badge";
import { Spinner } from "@/shared/ui/spinner";
import { Skeleton } from "@/shared/ui/skeleton";

describe("shared controls", () => {
  it("uses native buttons, focus rings, stable identity and overriding disabled behavior", () => {
    const click = vi.fn();
    const view = render(<Button data-testid="action" onClick={click}>Save</Button>);
    const button = screen.getByRole("button", { name: "Save" });
    expect(button).toHaveAttribute("type", "button");
    button.focus();
    expect(button).toHaveFocus();
    expect(button.className).toContain("focus-visible:");
    expect(button).toHaveClass("cursor-pointer", "disabled:cursor-not-allowed");
    fireEvent.click(button);
    view.rerender(<Button data-testid="action" disabled onClick={click}>Save</Button>);
    fireEvent.click(button);
    expect(click).toHaveBeenCalledTimes(1);
    expect(button).toBeDisabled();
  });
  it("labels inputs and preserves native disabled state", () => {
    render(<Input id="draft" label="Search" data-testid="draft" disabled />);
    expect(screen.getByLabelText("Search")).toBeDisabled();
    expect(screen.getByTestId("draft")).toHaveClass("cursor-pointer", "disabled:cursor-not-allowed");
  });
  it("keeps badges readable and skeletons decorative", () => {
    render(<><Badge variant="success">In stock</Badge><Badge variant="warning">Low stock</Badge>
      <Badge variant="neutral">Out of stock</Badge><Spinner label="Loading content" />
      <Skeleton data-testid="placeholder" /></>);
    expect(screen.getByText("Out of stock")).toBeVisible();
    expect(screen.getByRole("status")).toHaveAccessibleName("Loading content");
    expect(screen.getByTestId("placeholder")).toHaveAttribute("aria-hidden", "true");
  });
});
