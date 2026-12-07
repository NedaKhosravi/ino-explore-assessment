import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { SearchControls } from "@/features/search/search-controls";
import { categories } from "@/data/types";

it("labels controls, preserves test identities and exposes category selection", () => {
  const onCategory = vi.fn();
  const onDraft = vi.fn();
  const onClearSearch = vi.fn();
  render(<SearchControls draft="studio" category="home" canClear onDraft={onDraft}
    onCategory={onCategory} onClearSearch={onClearSearch} />);
  const input = screen.getByRole("searchbox", { name: "Search discoveries" });
  input.focus();
  expect(input).toHaveFocus();
  expect(input).toHaveAttribute("data-testid", "search-input");
  expect(input).toHaveClass("cursor-pointer");
  fireEvent.change(input, { target: { value: "new" } });
  expect(onDraft).toHaveBeenCalledWith("new");
  const select = screen.getByRole("combobox", { name: "Category" });
  expect(select).toHaveValue("home");
  expect(screen.getByTestId("search-category-pill-home")).toHaveAttribute("aria-pressed", "true");
  const fashion = screen.getByRole("button", { name: "Fashion" });
  fashion.focus();
  expect(fashion).toHaveFocus();
  fireEvent.click(fashion);
  expect(onCategory).toHaveBeenLastCalledWith("fashion");
  for (const category of categories) {
    expect(screen.getByTestId(`search-category-${category}`)).toBeInTheDocument();
    fireEvent.change(select, { target: { value: category } });
    expect(onCategory).toHaveBeenLastCalledWith(category);
  }
  fireEvent.change(select, { target: { value: "" } });
  expect(onCategory).toHaveBeenLastCalledWith(null);
  fireEvent.click(screen.getByRole("button", { name: "Clear search" }));
  expect(onClearSearch).toHaveBeenCalledOnce();
});

it("disables clear behavior and uses the overriding disabled cursor", () => {
  const onClearSearch = vi.fn();
  render(<SearchControls draft="" category={null} canClear={false} onDraft={vi.fn()}
    onCategory={vi.fn()} onClearSearch={onClearSearch} />);
  const clear = screen.getByTestId("search-clear");
  expect(clear).toBeDisabled();
  expect(clear).toHaveClass("disabled:cursor-not-allowed");
  fireEvent.click(clear);
  expect(onClearSearch).not.toHaveBeenCalled();
  expect(screen.getByTestId("search-input")).toBeEnabled();
  expect(screen.getByTestId("search-category")).toBeEnabled();
});
