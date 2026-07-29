import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";

import { getCatalog } from "@/modules/shop/catalog.server";
import { ProductGrid } from "@/modules/shop/product-grid";

async function HomeContent() {
  await connection();
  const catalog = await getCatalog({ pageSize: 8 });
  return (
    <div className="space-y-10">
      <section className="rounded-3xl bg-zinc-900 px-6 py-16 text-white sm:px-12">
        <p className="mb-3 text-sm text-zinc-300">Commerce Kit</p>
        <h1 className="max-w-2xl text-4xl font-black leading-tight">
          خرید ساده، شفاف و مطمئن
        </h1>
        <Link className="mt-8 inline-block rounded-xl bg-white px-5 py-3 text-zinc-950" href="/shop">
          مشاهده محصولات
        </Link>
      </section>
      <section className="space-y-6">
        <h2 className="text-2xl font-bold">محصولات تازه</h2>
        <ProductGrid products={catalog.items} />
      </section>
    </div>
  );
}

export default function HomePage() {
  return (
    <Suspense fallback={<p>در حال بارگذاری محصولات…</p>}>
      <HomeContent />
    </Suspense>
  );
}
