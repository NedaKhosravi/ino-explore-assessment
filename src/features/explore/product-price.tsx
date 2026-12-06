export function ProductPrice({ productId, fallbackPrice, currency, contentId }: {
  productId: string; fallbackPrice: number; currency: "USD"; contentId: string;
}) {
  const formatted = new Intl.NumberFormat("en-US", { style: "currency", currency }).format(fallbackPrice / 100);
  return <p data-testid={`price-${contentId}-${productId}`} className="font-semibold tabular-nums text-ink">
    <span>{formatted}</span> <span className="text-xs font-normal text-muted">{currency}</span>
  </p>;
}
