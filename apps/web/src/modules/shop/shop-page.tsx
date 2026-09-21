import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";

import { CatalogActionLink } from "./_catalog-action-link";
import { CatalogActiveFilters } from "./_catalog-active-filters";
import { CatalogFilters } from "./_catalog-filters";
import { CatalogPagination } from "./_catalog-pagination";
import { CatalogProvider } from "./_catalog-provider";
import { CatalogResults } from "./_catalog-results";
import { CatalogSearch } from "./_catalog-search";
import { readCatalogState } from "./_catalog-state";
import { CatalogToolbar } from "./_catalog-toolbar";
import { ShopBreadcrumbs } from "./_shop-breadcrumbs";
import { ShopPageSkeleton } from "./_shop-skeleton";
import { getCatalog, getCatalogFacets } from "./catalog.server";
import { ProductGrid } from "./product-grid";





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

async function ShopContent({
  categorySlug,
  searchParams,
}: ShopPageProps) {
  await connection();
  const params = await searchParams;
  const raw = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    for (const item of Array.isArray(value) ? value : value === undefined ? [] : [value]) raw.append(key, item);
  }
  const applied = readCatalogState(raw);
  const { page, q: query, min, max, sort, tag: tags } = applied;
  const minimumPrice = min ?? undefined;
  const maximumPrice = max ?? undefined;
  const [catalog, facets] = await Promise.all([
    getCatalog({
      category: categorySlug ?? value(params, "category"),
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
  const selectedCategory = categorySlug
    ? facets.categories.find((category) => category.slug === categorySlug)
    : undefined;
  if (categorySlug && !selectedCategory) notFound();
  return (
    <CatalogProvider
      applied={applied}
      categorySlug={categorySlug}
      facets={facets}
      resultPage={catalog.page}
      totalItems={catalog.totalItems}
      totalPages={catalog.totalPages}
    >
    <div
      className="pt-24 pb-16 md:pt-28 md:pb-24"
    >
      <section className="site-container">
        <ShopBreadcrumbs
          items={
            selectedCategory
              ? [
                  { label: "فروشگاه", href: "/shop" },
                  { label: selectedCategory.title },
                ]
              : [{ label: "فروشگاه" }]
          }
        />

        <header className="grid items-end gap-5 pb-7 lg:grid-cols-[20rem_minmax(0,1fr)] lg:gap-8 lg:pb-10">
          <div className="min-w-0">
            <h1 className="text-2xl leading-relaxed font-black wrap-anywhere sm:text-3xl">
              {selectedCategory?.title ?? "فروشگاه کلاه"}
            </h1>
            <p className="text-muted mt-2 max-w-2xl text-sm leading-7">
              {selectedCategory?.description ??
                "کلاه دلخواهتان را پیدا کنید؛ برای خرید تکی یا تعدادی."}
            </p>
          </div>

          <CatalogSearch />
        </header>

        <div className="grid items-start gap-6 lg:grid-cols-[20rem_minmax(0,1fr)] lg:gap-8">
          <aside
            aria-labelledby="shop-filters-title"
            className="bg-surface hidden rounded-2xl border p-5 lg:block"
          >
            <h2
              className="mb-6 border-b pb-4 text-base font-bold"
              id="shop-filters-title"
            >
              فیلتر محصولات
            </h2>
            <CatalogFilters />
          </aside>

          <section aria-label="نتایج محصولات" className="min-w-0">
            <CatalogToolbar />

            <CatalogActiveFilters />
            <CatalogResults>
              <div className="@container pt-6">
                <ProductGrid products={catalog.items} resetControl={<CatalogActionLink action={{ type: "reset" }} className="rounded-field bg-accent text-accent-foreground mt-3 inline-flex min-h-12 items-center px-5 text-sm font-bold">مشاهده همه محصولات</CatalogActionLink>} />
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
