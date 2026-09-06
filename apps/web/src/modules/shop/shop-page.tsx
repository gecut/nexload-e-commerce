import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";

import { getCatalog, getCatalogFacets } from "./catalog.server";
import { ProductGrid } from "./product-grid";

import { SearchIcon } from "@/shared/ui/icons";
import { Pagination } from "@/shared/ui/pagination";

type SearchParams = Record<string, string | string[] | undefined>;

type ShopPageProps = {
  categorySlug?: string
  pathname?: string
  searchParams: Promise<SearchParams>
};

function value(params: SearchParams, key: string): string | undefined {
  const current = params[key];
  return typeof current === "string" ? current : undefined;
}

function numberValue(params: SearchParams, key: string): number | undefined {
  const parsed = Number(value(params, key));
  return Number.isSafeInteger(parsed) && parsed >= 0 ? parsed : undefined;
}

async function ShopContent({ categorySlug, pathname = "/shop", searchParams }: ShopPageProps) {
  await connection();
  const params = await searchParams;
  const page = Math.max(1, Number(value(params, "page") ?? 1) || 1);
  const query = value(params, "q");
  const minimumPrice = numberValue(params, "min");
  const maximumPrice = numberValue(params, "max");
  const sortValue = value(params, "sort");
  const sort = sortValue === "price-asc" || sortValue === "price-desc" ? sortValue : "newest";
  const tags = (Array.isArray(params.tag) ? params.tag : params.tag ? [params.tag] : [])
    .filter((item): item is string => typeof item === "string");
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
  const urlQuery = new URLSearchParams();
  for (const [key, raw] of Object.entries(params)) {
    for (const item of Array.isArray(raw) ? raw : raw ? [raw] : []) urlQuery.append(key, item);
  }
  urlQuery.delete("page");

  return (
    <div className="bg-background-secondary pb-20 pt-28 md:pt-32">
      <section className="site-container">
        <nav aria-label="مسیر صفحه" className="mb-5 flex gap-2 text-xs text-foreground/60">
          <Link className="hover:text-accent" href="/">خانه</Link><span>/</span>
          <Link className="hover:text-accent" href="/shop">فروشگاه</Link>
          {selectedCategory ? <><span>/</span><strong className="text-foreground">{selectedCategory.title}</strong></> : null}
        </nav>

        <header className="mb-8 rounded-3xl bg-brand-ink px-6 py-8 text-background shadow-[0_20px_60px_rgb(20_28_105_/_0.15)] md:px-10 md:py-10">
          <span className="text-sm font-bold text-accent-on-brand">انتخاب ساده، قیمت شفاف</span>
          <h1 className="mt-2 text-3xl font-black md:text-5xl">{selectedCategory?.title ?? "فروشگاه کلاه"}</h1>
          <p className="mt-3 max-w-2xl text-sm leading-8 text-background/65 md:text-base">
            {selectedCategory?.description ?? "مدل مناسب را پیدا کنید؛ قیمت تعدادی هر محصول از منبع اصلی فروشگاه محاسبه می‌شود."}
          </p>
        </header>

        <form className="mb-8 grid gap-4 rounded-3xl border bg-background p-4 shadow-[0_12px_40px_rgb(20_28_105_/_0.04)] md:p-5" method="get">
          <div className="flex gap-2">
            <label className="relative min-w-0 flex-1">
              <span className="sr-only">جست‌وجوی محصول</span>
              <SearchIcon className="pointer-events-none absolute end-4 top-1/2 size-5 -translate-y-1/2 text-foreground/60" />
              <input className="field pe-12" defaultValue={query} name="q" placeholder="نام محصول را جست‌وجو کنید" type="search" />
            </label>
            <button className="min-h-12 rounded-xl bg-accent px-5 font-black text-background" type="submit">جست‌وجو</button>
          </div>

          <details className="group rounded-2xl border p-4 lg:open" open>
            <summary className="cursor-pointer list-none font-black lg:hidden">فیلتر و مرتب‌سازی</summary>
            <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:mt-0 lg:grid-cols-4">
              {!categorySlug ? (
                <label className="grid gap-2 text-sm font-bold">
                  دسته‌بندی
                  <select className="field" defaultValue={value(params, "category") ?? ""} name="category">
                    <option value="">همه دسته‌ها</option>
                    {facets.categories.map((category) => <option key={String(category.id)} value={category.slug}>{category.title}</option>)}
                  </select>
                </label>
              ) : null}
              <label className="grid gap-2 text-sm font-bold">
                مرتب‌سازی
                <select className="field" defaultValue={sort} name="sort">
                  <option value="newest">جدیدترین</option>
                  <option value="price-asc">کمترین قیمت</option>
                  <option value="price-desc">بیشترین قیمت</option>
                </select>
              </label>
              <label className="grid gap-2 text-sm font-bold">
                حداقل قیمت (ریال)
                <input className="field" defaultValue={minimumPrice} inputMode="numeric" min="0" name="min" type="number" />
              </label>
              <label className="grid gap-2 text-sm font-bold">
                حداکثر قیمت (ریال)
                <input className="field" defaultValue={maximumPrice} inputMode="numeric" min="0" name="max" type="number" />
              </label>
            </div>
            {facets.tags.length > 0 ? (
              <fieldset className="mt-4 border-t pt-4">
                <legend className="mb-3 text-sm font-black">ویژگی‌ها</legend>
                <div className="flex flex-wrap gap-2">
                  {facets.tags.map((tag) => (
                    <label key={String(tag.id)} className="cursor-pointer rounded-full border px-3 py-2 text-xs font-bold has-checked:border-accent has-checked:bg-accent/8 has-checked:text-accent has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent">
                      <input className="sr-only" defaultChecked={tags.includes(tag.slug)} name="tag" type="checkbox" value={tag.slug} />
                      {tag.title}
                    </label>
                  ))}
                </div>
              </fieldset>
            ) : null}
            <div className="mt-4 flex flex-wrap gap-2 border-t pt-4">
              <button className="rounded-xl bg-brand-ink px-5 py-3 text-sm font-black text-background" type="submit">اعمال فیلترها</button>
              <Link className="rounded-xl border px-5 py-3 text-sm font-black" href={pathname}>پاک کردن فیلترها</Link>
            </div>
          </details>
        </form>

        <div className="mb-5 flex items-center justify-between gap-4">
          <h2 className="text-xl font-black md:text-2xl">{selectedCategory ? `محصولات ${selectedCategory.title}` : "همه محصولات"}</h2>
          <span className="text-sm text-foreground/60">{catalog.totalItems.toLocaleString("fa-IR")} محصول</span>
        </div>
        <ProductGrid products={catalog.items} />
        <Pagination currentPage={catalog.page} pathname={pathname} query={urlQuery} totalPages={catalog.totalPages} />
      </section>
    </div>
  );
}

export function ShopPage(props: ShopPageProps) {
  return (
    <Suspense fallback={<ShopPageSkeleton />}>
      <ShopContent {...props} />
    </Suspense>
  );
}

function ShopPageSkeleton() {
  return <div className="site-container min-h-[60dvh] pt-32"><div className="h-48 animate-pulse rounded-3xl bg-overlay" /></div>;
}
