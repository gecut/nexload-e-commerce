import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";

import { ProductReviews } from "@/modules/reviews/product-reviews";
import { AddToCart } from "@/modules/shop/add-to-cart";
import { getProduct } from "@/modules/shop/catalog.server";

type ProductPageProps = { params: Promise<{ slug: string }> };

async function ProductContent({ params }: ProductPageProps) {
  await connection();
  const { slug } = await params;
  const product = await getProduct(slug).catch(() => null);
  if (!product) notFound();
  return (
    <article className="space-y-8">
      <div>
        <p className="text-sm text-zinc-500">کد محصول: {product.slug}</p>
        <h1 className="mt-2 text-4xl font-black">{product.title}</h1>
      </div>
      <ul className="grid gap-3">
        {product.variants.map((variant) => (
          <li key={String(variant.id)} className="flex justify-between rounded-xl border bg-white p-4">
            <span>{variant.title}</span>
            <span>{variant.price.toLocaleString("fa-IR")} ریال</span>
          </li>
        ))}
      </ul>
      <AddToCart variants={product.variants} />
      <ProductReviews productId={product.id} />
    </article>
  );
}

export default function ProductPage(props: ProductPageProps) {
  return (
    <Suspense fallback={<p>در حال بارگذاری محصول…</p>}>
      <ProductContent {...props} />
    </Suspense>
  );
}
