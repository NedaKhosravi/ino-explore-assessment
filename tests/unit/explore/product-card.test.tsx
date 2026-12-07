import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import { ProductCard } from "@/features/explore/product-card";
import type { Product } from "@/data";

const product: Product = { id: "p1", title: "Linen Shirt", brand: "Fieldwork", image: "https://example.com/shirt.jpg",
  price: 6800, currency: "USD", category: "fashion", stockStatus: "in_stock" };

it("shows every product field, readable stock and fallback minor-unit price", () => {
  const view = render(<ProductCard product={product} contentId="c1" />);
  for (const text of ["Linen Shirt", "Fieldwork", "USD", "Fashion", "In stock", "$68.00"]) {
    expect(screen.getByText(text)).toBeVisible();
  }
  expect(screen.getByTestId("product-c1-p1")).toBeVisible();
  expect(screen.queryByText("p1")).not.toBeInTheDocument();
  fireEvent.error(screen.getByAltText("Linen Shirt"));
  expect(screen.getByRole("img", { name: /unavailable/ })).toBeVisible();
  view.rerender(<><ProductCard product={{ ...product, price: 0, stockStatus: "low_stock" }} contentId="c1" />
    <ProductCard product={{ ...product, stockStatus: "out_of_stock" }} contentId="c2" /></>);
  expect(screen.getByText("$0.00")).toBeVisible();
  expect(screen.getByText("Low stock")).toBeVisible();
  expect(screen.getByText("Out of stock")).toBeVisible();
  expect(screen.getByTestId("product-c2-p1")).toBeVisible();
});
