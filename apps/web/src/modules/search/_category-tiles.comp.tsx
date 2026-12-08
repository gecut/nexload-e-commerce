import type { MouseEvent } from "react";

import Link from "next/link";
import { match } from "ts-pattern";

import { CdnImage, type MediaLike } from "@/shared/ui";

/** The shape the header's categories already have; declared here so `search` never imports `site-chrome`. */
export type SearchCategory = {
  id: number | string;
  image: MediaLike | null;
  slug: string;
  title: string;
};

export type SearchCategoryTilesProps = {
  categories: readonly SearchCategory[];
  /** The href of the page on screen: its tile gets `aria-current="page"`, accent text and an accent dot. */
  currentHref?: string;
  /** Runs when a tile is followed, so an overlay that holds the tiles can close itself. */
  onNavigate?: (href: string, event: MouseEvent<HTMLAnchorElement>) => void;
  /**
   * `panel`: a four-column grid of 56px photos. `sheet`: one horizontal row of 80px tiles, the shop's category rail.
   */
  variant: "panel" | "sheet";
};

type Layout = {
  image: string;
  item: string;
  list: string;
  scroller?: string;
  sizes: string;
  thumbnail: boolean;
};

// Same tile language as the shop's category rail (`catalog/_category-rail.comp.client.tsx`).
// Flat language: no edge line at rest, on hover or for the current tile. Keyboard focus keeps
// its accent outline; the current tile shows accent text and a small accent dot under it.
const frameClassName =
  "bg-surface-secondary relative grid shrink-0 place-items-center overflow-hidden rounded-card group-focus-visible/tile:outline-2 group-focus-visible/tile:outline-offset-2 group-focus-visible/tile:outline-accent";
const labelClassName =
  "text-muted type-caption line-clamp-1 text-center font-semibold transition-colors duration-fast ease-standard pointer-fine:group-hover/tile:text-foreground group-aria-[current=page]/tile:text-accent";
const currentDotClassName =
  "size-1.5 shrink-0 rounded-full bg-transparent group-aria-[current=page]/tile:bg-accent";

function layoutFor(variant: SearchCategoryTilesProps["variant"]): Layout {
  return (
    match(variant)
      .with("panel", () => ({
        image: "size-14",
        item: "min-w-0",
        list: "grid grid-cols-4 gap-x-3 gap-y-4",
        sizes: "56px",
        thumbnail: true,
      }))
      .with("sheet", () => ({
        image: "aspect-square w-full",
        item: "w-20 shrink-0 snap-start",
        // `w-max`: the row is as wide as its tiles, so the scroller's end padding is kept too.
        list: "flex w-max gap-4 py-1.5",
        // scroll-px: snapping stops a tile at the padding, not flush against the screen edge.
        scroller: "hide-scrollbar -mx-6 snap-x snap-mandatory scroll-px-6 overflow-x-auto overscroll-x-contain px-6",
        sizes: "80px",
        thumbnail: false,
      }))
      .exhaustive()
  );
}

/** The categories as photo tiles: the starting point before typing, after a search finds nothing, and in the header menu. */
export function SearchCategoryTiles({
  categories,
  currentHref,
  onNavigate,
  variant,
}: SearchCategoryTilesProps) {
  if (categories.length === 0) return null;

  const layout = layoutFor(variant);

  return (
    <div className="flex flex-col gap-2">
      <h2 className="text-muted type-label">دسته‌ها</h2>
      <div className={layout.scroller}>
        <ul className={layout.list}>
          {categories.map((category) => {
            const href = `/shop/c/${category.slug}`;

            return (
              <li key={category.id} className={layout.item}>
                <Link
                  aria-current={href === currentHref ? "page" : undefined}
                  className="group/tile duration-fast ease-standard flex flex-col items-center gap-2 transition-transform select-none focus-visible:outline-none active:scale-[0.98] motion-reduce:active:scale-100"
                  href={href}
                  onClick={
                    onNavigate ? (event) => onNavigate(href, event) : undefined
                  }
                >
                  <span className={`${frameClassName} ${layout.image}`}>
                    <CdnImage
                      alt=""
                      className="object-cover"
                      fallbackType="product"
                      fill
                      media={category.image}
                      sizes={layout.sizes}
                      variant={layout.thumbnail ? "thumbnail" : "card"}
                    />
                  </span>
                  <span className={`${labelClassName} max-w-full`}>
                    {category.title}
                  </span>
                  <span aria-hidden="true" className={currentDotClassName} />
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
