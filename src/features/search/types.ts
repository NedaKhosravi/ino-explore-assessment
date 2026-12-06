import type { Category } from "@/data";
import type { Ref } from "react";

export interface SearchCriteria {
  readonly query: string;
  readonly category: Category | null;
}

export interface SearchControlsProps {
  draft: string;
  category: Category | null;
  canClear: boolean;
  inputRef?: Ref<HTMLInputElement>;
  onDraft(value: string): void;
  onCategory(value: Category | null): void;
  onClearSearch(): void;
}
