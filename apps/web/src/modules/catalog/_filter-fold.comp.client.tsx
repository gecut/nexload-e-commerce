"use client";

import type { ReactNode } from "react";

import { AltArrowDown } from "@solar-icons/react-perf/category/arrows/Linear";
import { useId } from "react";
import { Button } from "react-aria-components";

import { formatNumber } from "@/shared/lib";

import { useFold } from "./_listing-place.hook.client";

type FilterFoldProps = {
  children: ReactNode;
  /** How many choices inside are selected; shown on the row so a closed fold still says what it holds. */
  count?: number;
  defaultOpen?: boolean;
  label: string;
  /** Names the fold: `label` can be the current choice. */
  name: string;
};

/**
 * A filter row that folds its choices away (owner decision 2026-12-08/09): the row names the group,
 * or the current choice, and opens only when the visitor asks. Shared by the category tree and the
 * feature groups, in the navy desktop panel and the white mobile sheet alike.
 */
export function FilterFold({ children, count = 0, defaultOpen = false, label, name }: FilterFoldProps) {
  const [isOpen, toggle] = useFold(name, defaultOpen);
  const panelId = useId();

  return (
    <div className="grid gap-2">
      <Button
        aria-controls={panelId}
        aria-expanded={isOpen}
        className="group/fold bg-surface-secondary pointer-fine:hover:bg-surface-tertiary min-h-control-sm rounded-soft type-body duration-fast data-focus-visible:outline-focus flex w-full cursor-pointer items-center justify-between gap-3 px-3 text-start font-semibold transition-colors outline-none data-focus-visible:outline-2 data-focus-visible:outline-offset-2"
        onPress={toggle}
      >
        <span className="flex min-w-0 items-center gap-2">
          <span className="min-w-0 truncate">{label}</span>
          {count > 0 ? (
            <span className="bg-accent text-accent-foreground type-caption rounded-soft-sm grid min-w-5 place-items-center px-1.5 tabular-nums">
              {formatNumber(count)}
            </span>
          ) : null}
        </span>
        <AltArrowDown
          aria-hidden="true"
          className="duration-fast ease-standard size-4 shrink-0 transition-transform group-aria-expanded/fold:rotate-180"
        />
      </Button>
      <div className="pt-1 pb-2" hidden={!isOpen} id={panelId}>
        {children}
      </div>
    </div>
  );
}
