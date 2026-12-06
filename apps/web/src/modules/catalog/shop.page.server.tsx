import { buttonVariants } from "@heroui/styles";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { Breadcrumbs } from "@/shared/ui";

import { CatalogActionLink } from "./_action-link.comp.client";
import { CatalogActiveFilters } from "./_active-filters.comp.client";
import { CatalogFilters } from "./_filters.comp.client";
import { CatalogProvider } from "./_listing.provider.client";
import { CatalogPagination } from "./_pagination.comp.client";
import { CatalogResults } from "./_results.comp.client";
import { CatalogSearch } from "./_search.comp.client";
import { ShopPageSkeleton } from "./_shop.skeleton";
import { readCatalogState } from "./_state.util";
import { CatalogToolbar } from "./_toolbar.comp.client";
import { ProductGrid } from "./product-grid.comp";
import { getCatalog, getCatalogFacets } from "./storefront.service.server";

type SearchParams = Record<string, string | string[] | undefined>;

type ShopPageProps = {
  categorySlug?: string;
  pathname?: string;
  searchParams: Promise<SearchParams>;
};

function value(params: SearchParams, key: string): string | undefined {
  const current = params[key];

  return typeof current === "string" ? current : undefined;
}

async function ShopContent({ categorySlug, searchParams }: ShopPageProps) {
  const params = await searchParams;
  const raw = new URLSearchParams();

  for (const [key, value] of Object.entries(params)) {
    for (const item of Array.isArray(value)
      ? value
      : value === undefined
        ? []
        : [value])
      raw.append(key, item);
  }
  const applied = readCatalogState(raw);
  const { page, q: query, min, max, sort, tag: tags } = applied;
  const minimumPrice = min ?? undefined;
  const maximumPrice = max ?? undefined;

  const rawCategoryParam = categorySlug ?? value(params, "category");
  const normalizedCategorySlug = rawCategoryParam
    ? decodeURIComponent(rawCategoryParam)
    : undefined;

  const [catalog, facets] = await Promise.all([
    getCatalog({
      category: normalizedCategorySlug,
      maximumPrice,
      minimumPrice,
      page,
      pageSize: 24,
      query,
      sort,
      tags,
    }),
    getCatalogFacets(),
  ]);

  const selectedCategory = normalizedCategorySlug
    ? facets.categories.find(
        (category) =>
          category.slug === normalizedCategorySlug ||
          decodeURIComponent(category.slug) === normalizedCategorySlug,
      )
    : undefined;

  if (normalizedCategorySlug && !selectedCategory) notFound();

  return (
    <CatalogProvider
      applied={applied}
      categorySlug={selectedCategory?.slug ?? normalizedCategorySlug}
      facets={facets}
      resultPage={catalog.page}
      totalItems={catalog.totalItems}
      totalPages={catalog.totalPages}
    >
      <div className="pt-header-clear pb-section">
        <section className="site-container">
          <Breadcrumbs
            className="mb-6"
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

          <header className="grid items-end gap-block pb-7 lg:grid-cols-[20rem_minmax(0,1fr)] lg:pb-10">
            <div className="min-w-0">
              <h1 className="type-page-title wrap-anywhere">
                {selectedCategory?.title ?? "فروشگاه کلاه"}
              </h1>
              <p className="text-muted mt-2 max-w-2xl type-body">
                {selectedCategory?.description ??
                  "کلاه دلخواهتان را پیدا کنید؛ برای خرید تکی یا تعدادی."}
              </p>
            </div>

            <CatalogSearch />
          </header>

          <div className="grid items-start gap-block lg:grid-cols-[20rem_minmax(0,1fr)]">
            {/* The sticky filter panel scrolls inside the viewport below its */}
            {/* lg:top-28 offset (sticky-aside-max-height). */}
            <aside
              aria-label="فیلتر محصولات"
              className="bg-surface hidden rounded-card border p-5 lg:block lg:sticky lg:top-28 lg:self-start lg:sticky-aside-max-height lg:overflow-y-auto lg:overscroll-contain"
            >
              <CatalogFilters />
            </aside>

            <section aria-label="نتایج محصولات" className="min-w-0">
              <CatalogToolbar />

              <CatalogActiveFilters />
              <CatalogResults>
                <div className="@container min-h-128 pt-6">
                  <ProductGrid
                    products={catalog.items}
                    resetControl={
                      <CatalogActionLink
                        action={{ type: "reset" }}
                        className={buttonVariants({ size: "lg", variant: "primary" })}
                      >
                        مشاهده همه محصولات
                      </CatalogActionLink>
                    }
                  />
                </div>
                <CatalogPagination />
              </CatalogResults>
            </section>
          </div>
        </section>
      </div>
    </CatalogProvider>
  );
}

export function ShopPage(props: ShopPageProps) {
  return (
    <Suspense fallback={<ShopPageSkeleton />}>
      <ShopContent {...props} />
    </Suspense>
  );
}
