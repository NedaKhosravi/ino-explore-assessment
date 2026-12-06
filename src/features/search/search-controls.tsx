"use client";

import { Button, Input } from "@/shared/ui";
import { categories } from "@/data/types";
import type { SearchControlsProps } from "./types";

export function SearchControls({ draft, category, canClear, inputRef, onDraft,
  onCategory, onClearSearch }: SearchControlsProps) {
  return <section aria-label="Search and filter discoveries" data-testid="search-controls"
    className="mb-6 grid items-end gap-4 rounded-card border border-line bg-surface p-4 sm:grid-cols-[1fr_auto]">
    <div className="flex items-end gap-2">
      <div className="min-w-0 flex-1">
        <Input id="explore-search" label="Search discoveries" type="search" value={draft} ref={inputRef}
          data-testid="search-input" placeholder="Creators, products, or inspiration"
          onChange={event => onDraft(event.target.value)} />
      </div>
      <Button data-testid="search-clear" onClick={onClearSearch} disabled={!canClear}
        aria-label="Clear search">Clear</Button>
    </div>
    <div className="space-y-2">
      <label htmlFor="explore-category" className="block text-sm font-semibold">Category</label>
      <select id="explore-category" data-testid="search-category" value={category ?? ""}
        onChange={event => onCategory(categories.find(value => value === event.target.value) ?? null)}
        className="min-h-11 w-full cursor-pointer rounded-control border border-line bg-surface px-3
          focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus
          disabled:cursor-not-allowed disabled:opacity-50">
        <option value="" data-testid="search-category-all">All</option>
        {categories.map(value => <option key={value} value={value} data-testid={`search-category-${value}`}>
          {value[0].toUpperCase() + value.slice(1)}
        </option>)}
      </select>
    </div>
  </section>;
}
