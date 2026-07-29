import Image from "next/image";
import Link from "next/link";

import type { AwaitedCatalog } from "./types";

type ProductGridProps = {
  products: AwaitedCatalog["items"]
};

export function ProductGrid({ products }: ProductGridProps) {
  if (products.length === 0) {
    return <p className="rounded-2xl border p-8 text-center">محصولی پیدا نشد.</p>;
  }

  return (
    <ul className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
      {products.map((product) => (
        <li key={String(product.id)} className="overflow-hidden rounded-2xl border bg-white shadow-sm">
          <Link href={`/shop/${product.slug}`}>
            <div className="relative aspect-square bg-zinc-100">
              {product.image ? (
                <Image
                  alt={product.image.alt}
                  className="object-cover"
                  fill
                  sizes="(max-width: 640px) 100vw, 25vw"
                  src={product.image.url}
                />
              ) : null}
            </div>
            <div className="space-y-2 p-4">
              <h2 className="font-semibold">{product.title}</h2>
              <p className="text-sm text-zinc-600">
                از {product.minimumPrice.toLocaleString("fa-IR")} ریال
              </p>
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}
