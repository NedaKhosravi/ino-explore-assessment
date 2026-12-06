import { Button } from "@/shared/ui";

export function SearchEmptyState({ onClearFilters }: { onClearFilters(): void }) {
  return <div className="space-y-4 rounded-card border border-line bg-surface p-6">
    <p role="status" data-testid="search-empty">No discoveries match your search and category.</p>
    <Button data-testid="search-clear-filters" onClick={onClearFilters}>Clear filters</Button>
  </div>;
}
