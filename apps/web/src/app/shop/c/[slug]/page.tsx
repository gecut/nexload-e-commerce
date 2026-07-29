import { connection } from "next/server";
import { Suspense } from "react";

import { getCatalog } from "@/modules/shop/catalog.server";
import { ProductGrid } from "@/modules/shop/product-grid";

type CategoryPageProps = { params: Promise<{ slug: string }> };

async function CategoryContent({ params }: CategoryPageProps) {
  await connection();
  const { slug } = await params;
  const catalog = await getCatalog({ category: slug });
  return (
    <section className="space-y-6">
      <h1 className="text-3xl font-black">دسته‌بندی {slug}</h1>
      <ProductGrid products={catalog.items} />
    </section>
  );
}

export default function CategoryPage(props: CategoryPageProps) {
  return (
    <Suspense fallback={<p>در حال بارگذاری دسته‌بندی…</p>}>
      <CategoryContent {...props} />
    </Suspense>
  );
}
