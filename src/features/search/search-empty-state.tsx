import { Button } from "@/shared/ui";
import { Icon } from "@/shared/ui/icon";

export function SearchEmptyState({ onClearFilters }: { onClearFilters(): void }) {
  return <div className="flex flex-col items-center gap-4 rounded-card border border-line bg-surface px-6 py-16 text-center">
    <span className="rounded-full bg-canvas p-4 text-muted"><Icon name="search" className="size-7" /></span>
    <h2 className="text-xl font-semibold tracking-tight">No discoveries yet</h2>
    <p role="status" data-testid="search-empty">No discoveries match your search and category.</p>
    <Button data-testid="search-clear-filters" onClick={onClearFilters}
      className="rounded-full border-zinc-900 bg-zinc-900 px-6 text-white">Clear filters</Button>
  </div>;
}
