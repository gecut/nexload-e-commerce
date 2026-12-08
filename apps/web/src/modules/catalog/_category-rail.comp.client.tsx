"use client";

import { Widget } from "@solar-icons/react-perf/category/settings/Linear";

import { CdnImage } from "@/shared/ui";

import { CatalogActionLink } from "./_action-link.comp.client";
import { useCatalogData, useCatalogStatus } from "./_context.hook.client";

const tileClassName =
  "group/tile focus-visible:outline-none flex w-24 shrink-0 snap-start flex-col items-center gap-2 sm:w-28";
// Flat language: no edge line at rest, on hover or for the current tile. Keyboard focus keeps
// its accent outline; the current tile shows accent text and a small accent dot under it.
const frameClassName =
  "bg-surface-secondary relative grid aspect-square w-full place-items-center overflow-hidden rounded-card group-focus-visible/tile:outline-2 group-focus-visible/tile:outline-offset-2 group-focus-visible/tile:outline-accent";
const labelClassName =
  "text-muted pointer-fine:group-hover/tile:text-foreground group-aria-[current=page]/tile:text-accent type-caption line-clamp-1 text-center font-semibold transition-colors duration-fast ease-standard";
const currentDotClassName =
  "size-1.5 shrink-0 rounded-full bg-transparent group-aria-[current=page]/tile:bg-accent";

/** The categories as photo tiles under the quantity ruler: the second header step, never folded away. */
export function CatalogCategoryRail() {
  const { facets } = useCatalogData();
  const { filters, routeCategory } = useCatalogStatus();
  const active = filters.category ?? routeCategory;

  if (facets.categories.length === 0) return null;

  return (
    <div>
      {/* Labelled in the quantity ruler's style, so the two header steps read as one pattern. */}
      <p className="type-caption mb-2 font-semibold" id="category-rail-label">
        چه نوع کلاهی می‌خواهید؟
      </p>
      <nav
        aria-labelledby="category-rail-label"
        className="hide-scrollbar -mx-6 snap-x scroll-px-6 overflow-x-auto px-6 sm:-mx-1 sm:scroll-px-1 sm:px-1"
      >
        <ul className="flex gap-3 py-1.5 sm:gap-4">
          <li>
            <CatalogActionLink
              action={{ type: "filters", patch: { category: null } }}
              aria-current={active ? undefined : "page"}
              className={tileClassName}
            >
              <span className={`${frameClassName} bg-accent-soft text-accent`}>
                <Widget aria-hidden="true" className="size-8" />
              </span>
              <span className={labelClassName}>همه</span>
              <span aria-hidden="true" className={currentDotClassName} />
            </CatalogActionLink>
          </li>
          {facets.categories.map((category) => (
            <li key={category.slug}>
              <CatalogActionLink
                action={{ type: "filters", patch: { category: category.slug } }}
                aria-current={active === category.slug ? "page" : undefined}
                className={tileClassName}
              >
                <span className={frameClassName}>
                  <CdnImage
                    alt=""
                    className="object-cover"
                    fallbackType="product"
                    fill
                    media={category.image}
                    sizes="112px"
                    variant="card"
                  />
                </span>
                <span className={labelClassName}>{category.title}</span>
                <span aria-hidden="true" className={currentDotClassName} />
              </CatalogActionLink>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
