"use client";

import { Button, Input } from "@/shared/ui";
import { categories } from "@/data/types";
import { Icon } from "@/shared/ui/icon";
import type { SearchControlsProps } from "./types";

export function SearchControls({ draft, category, canClear, inputRef, onDraft,
  onCategory, onClearSearch }: SearchControlsProps) {
  return <section aria-label="Search and filter discoveries" data-testid="search-controls"
    className="sticky top-2 z-20 mb-6 space-y-3 rounded-card border border-line bg-surface/85 p-4 shadow-sm backdrop-blur-md">
    <div className="relative">
        <Input id="explore-search" label="Search discoveries" type="search" value={draft} ref={inputRef}
          data-testid="search-input" placeholder="Search discoveries" className="pr-20 pl-10 [&::-webkit-search-cancel-button]:appearance-none"
          onChange={event => onDraft(event.target.value)} />
      <Icon name="search" className="pointer-events-none absolute bottom-3 left-3 size-5 text-muted" />
      <Button data-testid="search-clear" onClick={onClearSearch} disabled={!canClear}
        className={draft ? "absolute right-1 bottom-0 border-0 bg-transparent px-3 text-muted" : "sr-only focus:not-sr-only"}
        aria-label="Clear search">Clear</Button>
    </div>
    <div className="sr-only focus-within:not-sr-only">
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
    <div role="group" aria-label="Browse categories" className="flex gap-2 overflow-x-auto pb-1">
      {[null, ...categories].map(value => <Button key={value ?? "all"}
        data-testid={`search-category-pill-${value ?? "all"}`} aria-pressed={category === value}
        onClick={() => onCategory(value)}
        className="shrink-0 rounded-full px-4 text-muted aria-pressed:border-selected aria-pressed:bg-selected aria-pressed:text-on-selected">
        {value ? value[0].toUpperCase() + value.slice(1) : "All"}
      </Button>)}
    </div>
  </section>;
}
