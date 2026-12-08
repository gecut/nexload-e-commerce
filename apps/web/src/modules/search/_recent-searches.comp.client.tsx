"use client";

import { Button } from "@heroui/react";
import { History } from "@solar-icons/react-perf/category/time/Linear";

import { TextButton } from "@/shared/ui";

export type SearchRecentProps = {
  onClear: () => void;
  onPick: (term: string) => void;
  /** Newest first; the caller hides the section when there are none. */
  terms: readonly string[];
};

/** The visitor's recent searches as pills; pressing one searches it again. */
export function SearchRecent({ onClear, onPick, terms }: SearchRecentProps) {
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-muted type-label">جست‌وجوهای اخیر</h2>
        <TextButton className="text-muted type-label pointer-fine:hover:text-foreground" onPress={onClear}>
          پاک کردن
        </TextButton>
      </div>
      <ul className="flex flex-wrap gap-2">
        {terms.map((term) => (
          <li key={term} className="min-w-0 max-w-full">
            <Button
              className="bg-surface-secondary text-foreground type-caption min-h-control-sm max-w-full gap-1.5 rounded-soft px-3 pointer-fine:hover:bg-default"
              onPress={() => onPick(term)}
              size="sm"
              variant="ghost"
            >
              <History aria-hidden="true" className="text-muted size-4 shrink-0" />
              <span className="min-w-0 truncate">{term}</span>
            </Button>
          </li>
        ))}
      </ul>
    </div>
  );
}
