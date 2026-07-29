import { connection } from "next/server";
import { Suspense } from "react";

import { getCatalog } from "@/modules/shop/catalog.server";
import { ProductGrid } from "@/modules/shop/product-grid";

type ShopPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>
};

async function ShopContent({ searchParams }: ShopPageProps) {
  await connection();
  const params = await searchParams;
  const page = Math.max(1, Number(params.page ?? 1) || 1);
  const query = typeof params.q === "string" ? params.q : undefined;
  const sort = params.sort === "price-asc" || params.sort === "price-desc"
    ? params.sort
    : "newest";
  const catalog = await getCatalog({ page, query, sort });

  return (
    <section className="space-y-6">
      <h1 className="text-3xl font-black">فروشگاه</h1>
      <form className="flex gap-3" method="get">
        <input
          className="min-w-0 flex-1 rounded-xl border bg-white px-4 py-3"
          defaultValue={query}
          name="q"
          placeholder="جست‌وجوی محصول"
        />
        <button className="rounded-xl bg-zinc-900 px-5 text-white" type="submit">جست‌وجو</button>
      </form>
      <ProductGrid products={catalog.items} />
      <p className="text-sm text-zinc-600">
        صفحه {catalog.page.toLocaleString("fa-IR")} از {catalog.totalPages.toLocaleString("fa-IR")}
      </p>
    </section>
  );
}

export default function ShopPage(props: ShopPageProps) {
  return (
    <Suspense fallback={<p>در حال بارگذاری فروشگاه…</p>}>
      <ShopContent {...props} />
    </Suspense>
  );
}
