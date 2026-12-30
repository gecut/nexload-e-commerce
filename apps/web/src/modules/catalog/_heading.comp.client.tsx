"use client";

import { Breadcrumbs } from "@/shared/ui";

import type { AwaitedCatalogFacets } from "./awaited.types";

import { AddressState } from "./_address-state.provider.client";

type ListingHeadingProps = { categories: AwaitedCatalogFacets["categories"] };

/** Where the visitor is. The categories moved into the filters (owner decision 2026-12-08), so it is the path and the title. */
export function ListingHeading({ categories }: ListingHeadingProps) {
  return (
    <AddressState>
      {(applied) => {
        const category = categories.find((item) => item.slug === applied.category);

        return (
          <header className="min-w-0">
            <Breadcrumbs
              items={
                category
                  ? [{ href: "/", label: "خانه" }, { href: "/shop", label: "فروشگاه" }, { label: category.title }]
                  : [{ href: "/", label: "خانه" }, { label: "فروشگاه" }]
              }
            />
            {/* The whole shop's name repeats the navigation, so it stays for SEO and screen readers only; a category's name says where the visitor is. */}
            {category ? (
              <>
                <h1 className="type-section-title mt-3 font-semibold text-balance wrap-anywhere">{category.title}</h1>
                {category.description ? (
                  <p className="text-muted type-caption mt-1 max-w-xl">{category.description}</p>
                ) : null}
              </>
            ) : (
              <h1 className="sr-only">همه محصولات</h1>
            )}
          </header>
        );
      }}
    </AddressState>
  );
}
