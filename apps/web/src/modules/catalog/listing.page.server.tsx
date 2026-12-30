import { notFound } from "next/navigation";

import { Breadcrumbs } from "@/shared/ui";

import type { CatalogState } from "./_state.util";

import { CatalogActiveFilters } from "./_active-filters.comp.client";
import { CatalogEmptyResults } from "./_empty-results.comp.client";
import { CatalogFilters } from "./_filters.comp.client";
import { CatalogProvider } from "./_listing.provider.client";
import { CatalogPagination } from "./_pagination.comp.client";
import { CatalogPromoChips } from "./_promo-chips.comp.client";
import { quantityOptions } from "./_quantity-options.util";
// Hidden for now (owner decision 2026-12-08); the owner will bring it back later.
// import { CatalogQuantityRuler } from "./_quantity-ruler.comp.client";
import { CatalogResults } from "./_results.comp.client";
import { CatalogSearch } from "./_search.comp.client";
import { CatalogToolbar } from "./_toolbar.comp.client";
import { ProductGrid } from "./product-grid.comp";
import { getCatalogFacets, getListing, getStoredListing } from "./storefront.service.server";

type ListingPageProps = {
  applied: CatalogState;
  /** A view of `/shop/results`. A page number past the end then says so; an address of its own is a missing page. */
  isResults?: boolean;
};

export async function ListingPage({ applied, isResults = false }: ListingPageProps) {
  const facets = await getCatalogFacets();
  const selectedCategory = applied.category
    ? facets.categories.find((category) => category.slug === applied.category)
    : undefined;

  if (applied.category && !selectedCategory) notFound();
  const catalog = isResults ? await getListing(applied, facets) : await getStoredListing(applied);

  if (!catalog) notFound();
  const options = quantityOptions(catalog.items);

  return (
    <CatalogProvider
      applied={applied}
      facets={facets}
      quantityOptions={options}
      resultPage={catalog.page}
      totalItems={catalog.totalItems}
      totalPages={catalog.totalPages}
    >
      <div className="site-container pt-header-clear pb-section">
        {/* The categories moved into the filters (owner decision 2026-12-08), so the header is the breadcrumbs and the title. */}
        <header className="flex flex-col gap-8">
          <div className="min-w-0">
            <Breadcrumbs
              items={
                selectedCategory
                  ? [
                      { label: "خانه", href: "/" },
                      { label: "فروشگاه", href: "/shop" },
                      { label: selectedCategory.title },
                    ]
                  : [{ label: "خانه", href: "/" }, { label: "فروشگاه" }]
              }
            />
            {/* The whole shop's name repeats the navigation, so it stays for SEO and screen readers only; a category's name says where the visitor is. */}
            {selectedCategory ? (
              <>
                <h1 className="type-section-title mt-3 font-semibold text-balance wrap-anywhere">
                  {selectedCategory.title}
                </h1>
                {selectedCategory.description ? (
                  <p className="text-muted type-caption mt-1 max-w-xl">
                    {selectedCategory.description}
                  </p>
                ) : null}
              </>
            ) : (
              <h1 className="sr-only">همه محصولات</h1>
            )}
          </div>
          {/* «قیمت‌ها را برای خرید چند عدد ببینم؟» is hidden for now (owner decision 2026-12-08). */}
          {/* <CatalogQuantityRuler /> */}
        </header>

        <div className="mt-8 grid items-start gap-x-12 gap-y-6 lg:grid-cols-[18rem_minmax(0,1fr)]">
          {/* The sticky filter panel scrolls inside the viewport below its */}
          {/* lg:top-header-sticky offset (sticky-aside-max-height). */}
          <aside
            aria-label="فیلتر محصولات"
            data-filter-panel=""
            className="lg:sticky-aside-max-height hidden lg:sticky lg:top-header-sticky lg:block lg:self-start lg:overflow-y-auto lg:overscroll-contain"
          >
            <CatalogFilters />
          </aside>

          <section aria-label="نتایج محصولات" className="min-w-0">
            <CatalogToolbar />
            {/* Promotional tags are collections, not features: quick chips by the results (owner decision 2026-12-09). */}
            <CatalogPromoChips />
            {/* The site header searches the whole shop; on a category page this one searches inside it. */}
            {selectedCategory ? (
              <CatalogSearch
                className="mt-4"
                placeholder={`جست‌وجو در ${selectedCategory.title}…`}
              />
            ) : null}
            <CatalogActiveFilters />
            <CatalogResults>
              <div className="@container pt-6">
                <ProductGrid
                  empty={<CatalogEmptyResults />}
                  products={catalog.items}
                  quantity={applied.qty}
                />
              </div>
              <CatalogPagination />
            </CatalogResults>
          </section>
        </div>
      </div>
    </CatalogProvider>
  );
}
