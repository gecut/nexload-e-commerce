"use client";

import { Popover } from "@heroui/react";
import { AltArrowDown } from "@solar-icons/react-perf/category/arrows/Linear";
import { useState } from "react";
import { Button } from "react-aria-components";

import { SearchCategoryTiles } from "@/modules/search";

import type { HeaderCategory } from "./_navigation.types";

type HeaderCategoryMenuProps = {
  categories: readonly HeaderCategory[];
};

/**
 * The desktop category menu: a press opens a popover of photo tiles, the same tiles the search
 * panel shows. Renders nothing when the site chrome has no categories (for example the CMS fallback).
 */
export function HeaderCategoryMenu({ categories }: HeaderCategoryMenuProps) {
  const [isOpen, setOpen] = useState(false);

  if (categories.length === 0) return null;

  return (
    <Popover isOpen={isOpen} onOpenChange={setOpen}>
      {/* Over the blue home hero (the header's data-on-hero) the trigger turns white with a faint white fill on hover. */}
      {/* flat-exception: focus ring. ring-focus reads --focus, which the header turns white over the hero. */}
      <Button className="text-muted pointer-fine:hover:bg-surface-secondary pointer-fine:hover:text-surface-foreground data-pressed:bg-surface-secondary group-data-[on-hero=true]/header:text-accent-foreground group-data-[on-hero=true]/header:pointer-fine:hover:bg-white/15 group-data-[on-hero=true]/header:pointer-fine:hover:text-accent-foreground group-data-[on-hero=true]/header:data-pressed:bg-white/15 min-h-control-sm rounded-soft type-body data-focus-visible:ring-focus inline-flex shrink-0 cursor-pointer items-center gap-1 px-3 font-semibold whitespace-nowrap header-tone outline-none data-focus-visible:ring-2">
        دسته‌بندی‌ها
        <AltArrowDown aria-hidden="true" className="size-4" />
      </Button>
      {/* flat-exception: floating layer. */}
      <Popover.Content
        className="header-popover rounded-surface shadow-overlay bg-surface w-lg"
        placement="bottom start"
      >
        <Popover.Dialog aria-label="دسته‌بندی‌ها" className="p-5">
          {/* Following a tile changes the page under the header, so the popover closes itself. */}
          <SearchCategoryTiles
            categories={categories}
            onNavigate={() => setOpen(false)}
            variant="panel"
          />
        </Popover.Dialog>
      </Popover.Content>
    </Popover>
  );
}
