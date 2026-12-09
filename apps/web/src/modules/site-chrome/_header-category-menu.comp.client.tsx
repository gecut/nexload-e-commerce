"use client";

import { Popover } from "@heroui/react";
import { AltArrowDown, ArrowLeft } from "@solar-icons/react-perf/category/arrows/Linear";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Button } from "react-aria-components";

import { SearchCategoryTiles } from "@/modules/search";
import { categoryTree } from "@/shared/lib";
import { CdnImage } from "@/shared/ui";

import type { HeaderCategory } from "./_navigation.types";

type HeaderCategoryMenuProps = {
  categories: readonly HeaderCategory[];
};

const categoryHref = (slug: string) => `/shop/c/${slug}`;

// Flat language: rows get a soft fill on hover, no edge line; the current page reads in accent.
const parentLinkClassName =
  "group/parent flex items-center gap-3 rounded-card p-2 -m-2 outline-none transition-colors duration-fast ease-standard pointer-fine:hover:bg-surface-secondary focus-visible:outline-2 focus-visible:outline-accent";
const childLinkClassName =
  "flex min-h-control-sm items-center rounded-soft px-2 type-body text-muted outline-none transition-colors duration-fast ease-standard pointer-fine:hover:bg-surface-secondary pointer-fine:hover:text-foreground aria-[current=page]:text-accent focus-visible:outline-2 focus-visible:outline-accent";

/**
 * The desktop category mega menu (owner decision 2026-12-08): one column per top-level category,
 * its photo and name on top and its children listed under it, then a link to the whole shop.
 * A flat list with no children keeps the photo tiles. Renders nothing when the site chrome has
 * no categories (for example the CMS fallback).
 */
export function HeaderCategoryMenu({ categories }: HeaderCategoryMenuProps) {
  const [isOpen, setOpen] = useState(false);
  const pathname = usePathname();

  if (categories.length === 0) return null;

  const tree = categoryTree(categories);
  const nested = tree.some((root) => root.children.length > 0);
  const close = () => setOpen(false);

  return (
    <Popover isOpen={isOpen} onOpenChange={setOpen}>
      {/* Over the blue home hero (the header's data-on-hero) the trigger turns white with a faint white fill on hover. */}
      {/* flat-exception: focus ring. ring-focus reads --focus, which the header turns white over the hero. */}
      <Button className="group/menu text-muted pointer-fine:hover:bg-surface-secondary pointer-fine:hover:text-surface-foreground data-pressed:bg-surface-secondary group-data-[on-hero=true]/header:text-accent-foreground group-data-[on-hero=true]/header:pointer-fine:hover:bg-white/15 group-data-[on-hero=true]/header:pointer-fine:hover:text-accent-foreground group-data-[on-hero=true]/header:data-pressed:bg-white/15 h-control rounded-soft type-body data-focus-visible:ring-focus inline-flex shrink-0 cursor-pointer items-center gap-1 px-3 font-semibold whitespace-nowrap header-tone outline-none data-focus-visible:ring-2">
        دسته‌بندی‌ها
        <AltArrowDown aria-hidden="true" className="size-4 transition-transform duration-fast ease-standard group-aria-expanded/menu:rotate-180" />
      </Button>
      {/* flat-exception: floating layer. */}
      <Popover.Content
        className={`header-popover rounded-surface shadow-overlay bg-surface overflow-hidden ${nested ? (tree.length > 2 ? "w-3xl" : "w-2xl") : "w-lg"}`}
        placement="bottom start"
      >
        <Popover.Dialog aria-label="دسته‌بندی‌ها">
          {nested ? (
            <>
              <div className={`grid gap-x-8 gap-y-6 p-6 ${tree.length > 2 ? "grid-cols-3" : "grid-cols-2"}`}>
                {tree.map((root) => (
                  <section key={root.id} aria-labelledby={`mega-${root.slug}`}>
                    <Link
                      aria-current={pathname === categoryHref(root.slug) ? "page" : undefined}
                      className={parentLinkClassName}
                      href={categoryHref(root.slug)}
                      onClick={close}
                    >
                      <span className="bg-surface-secondary rounded-card relative size-16 shrink-0 overflow-hidden">
                        <CdnImage
                          alt=""
                          className="object-cover"
                          fallbackType="product"
                          fill
                          media={root.image}
                          sizes="64px"
                          variant="thumbnail"
                        />
                      </span>
                      <span className="flex min-w-0 flex-col">
                        <span
                          className="type-body group-aria-[current=page]/parent:text-accent font-semibold"
                          id={`mega-${root.slug}`}
                        >
                          {root.title}
                        </span>
                        <span className="text-muted type-caption pointer-fine:group-hover/parent:text-accent duration-fast inline-flex items-center gap-1 transition-colors">
                          همهٔ مدل‌ها
                          <ArrowLeft aria-hidden="true" className="size-3.5" />
                        </span>
                      </span>
                    </Link>
                    {/* Only the family carries a photo; its children are text rows aligned under the family's name (4.25rem + the row's own 0.5rem = photo + gap). */}
                    {root.children.length > 0 ? (
                      <ul className="mt-3 flex flex-col gap-0.5 ps-17">
                        {root.children.map((child) => (
                          <li key={child.id}>
                            <Link
                              aria-current={pathname === categoryHref(child.slug) ? "page" : undefined}
                              className={childLinkClassName}
                              href={categoryHref(child.slug)}
                              onClick={close}
                            >
                              <span className="min-w-0 truncate">{child.title}</span>
                            </Link>
                          </li>
                        ))}
                      </ul>
                    ) : null}
                  </section>
                ))}
              </div>
              {/* The whole shop is an inset button under the columns: a way out when no family fits. Inset by */}
              {/* 0.5rem from the popover edge, its radius is the popover's minus that inset (concentric). */}
              <div className="px-2 pb-2">
                <Link
                  className="bg-surface-secondary text-accent type-body pointer-fine:hover:bg-surface-tertiary duration-fast focus-visible:outline-accent rounded-control flex min-h-control items-center justify-between gap-3 px-4 font-semibold transition-colors outline-none focus-visible:outline-2 focus-visible:-outline-offset-2"
                  href="/shop"
                  onClick={close}
                >
                  همهٔ محصولات فروشگاه
                  <ArrowLeft aria-hidden="true" className="size-5" />
                </Link>
              </div>
            </>
          ) : (
            <div className="p-5">
              {/* Following a tile changes the page under the header, so the popover closes itself. */}
              <SearchCategoryTiles categories={categories} onNavigate={close} variant="panel" />
            </div>
          )}
        </Popover.Dialog>
      </Popover.Content>
    </Popover>
  );
}
