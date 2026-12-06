import type { Product, StockStatus } from "@/data";
import { Badge, Media } from "@/shared/ui";
import { ProductPrice } from "./product-price";

const stock: Record<StockStatus, { label: string; variant: "success" | "warning" | "neutral" }> = {
  in_stock: { label: "In stock", variant: "success" },
  low_stock: { label: "Low stock", variant: "warning" },
  out_of_stock: { label: "Out of stock", variant: "neutral" },
};

export function ProductCard({ product, contentId }: { product: Product; contentId: string }) {
  const availability = stock[product.stockStatus];
  return <section aria-label={`Linked product: ${product.title}`} data-testid={`product-${contentId}-${product.id}`}
    className="flex min-w-0 gap-3 rounded-control border border-line bg-canvas p-3">
    <Media src={product.image} alt={product.title} data-testid={`product-image-${contentId}-${product.id}`}
      className="size-20 shrink-0 rounded-lg" />
    <div className="min-w-0 flex-1 space-y-1">
      <p className="text-xs text-muted">{product.brand}</p>
      <h3 className="text-sm font-semibold [overflow-wrap:anywhere]">{product.title}</h3>
      <ProductPrice productId={product.id} fallbackPrice={product.price} currency={product.currency} contentId={contentId} />
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs text-muted">{product.category[0].toUpperCase() + product.category.slice(1)}</span>
        <Badge variant={availability.variant} data-testid={`stock-${contentId}-${product.id}`}>{availability.label}</Badge>
      </div>
      <p className="text-xs text-muted">ID: <span>{product.id}</span></p>
    </div>
  </section>;
}
