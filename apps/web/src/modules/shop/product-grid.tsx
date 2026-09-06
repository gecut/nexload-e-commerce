import { ProductCard } from "@/shared/ui/product-card";

import type { AwaitedCatalog } from "./types";

type ProductGridProps = {
  products: AwaitedCatalog["items"]
};

export function ProductGrid({ products }: ProductGridProps) {
  if (products.length === 0) {
    return (
      <div className="rounded-3xl border border-dashed border-foreground/15 bg-background px-6 py-16 text-center">
        <h2 className="text-xl font-black">محصولی پیدا نشد</h2>
        <p className="mt-2 text-sm leading-7 text-foreground/60">فیلترها را تغییر دهید یا عبارت دیگری جست‌وجو کنید.</p>
      </div>
    );
  }

  return (
    <ul className="grid grid-cols-1 gap-5 min-[480px]:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {products.map((product) => (
        <li key={String(product.id)}><ProductCard product={product} /></li>
      ))}
    </ul>
  );
}
