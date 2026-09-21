import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { ProductDetails } from "./_product-details";
import { RelatedProducts } from "./_related-products";
import { ShopBreadcrumbs } from "./_shop-breadcrumbs";
import { ProductPageSkeleton } from "./_shop-skeleton";
import { getCatalog, getProduct } from "./catalog.server";
import { ProductGallery } from "./product-gallery";
import { ProductPurchasePanel } from "./product-purchase-panel";

import { ProductReviews } from "@/modules/reviews";

type ProductPageProps = {
  params: Promise<{ slug: string }>;
};

async function ProductContent({ params }: ProductPageProps) {
  const { slug } = await params;
  const product = await getProduct(slug).catch(() => null);
  if (!product) notFound();
  const category = product.categories[0];
  const related = category
    ? await getCatalog({ category: category.slug, page: 1, pageSize: 5 })
        .then((result) =>
          result.items.filter((item) => item.id !== product.id).slice(0, 4),
        )
        .catch(() => [])
    : [];

  return (
    <article className="pt-24 pb-16 md:pt-28 md:pb-24">
      <div className="site-container">
        <ShopBreadcrumbs
          items={[
            { label: "فروشگاه", href: "/shop" },
            ...(category
              ? [{ label: category.title, href: `/shop/c/${category.slug}` }]
              : []),
            { label: product.title },
          ]}
        />
        {/* grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-x-12 */}
        <div className="flex flex-col items-start gap-6">
          <header className="grid min-w-0 gap-3 lg:col-start-2 lg:row-start-1">
            <div className="text-muted flex flex-wrap gap-x-3 gap-y-1 text-xs">
              {product.categories.map((item) => (
                <Link
                  key={String(item.id)}
                  className="hover:text-accent inline-flex min-h-8 items-center"
                  href={`/shop/c/${item.slug}`}
                >
                  {item.title}
                </Link>
              ))}
            </div>
            <h1 className="text-2xl leading-relaxed font-black wrap-anywhere sm:text-3xl">
              {product.title}
            </h1>
          </header>

          <div className="flex gap-6 lg:gap-x-12 w-full">
            <div className="min-w-0 lg:sticky lg:top-24 lg:flex-1 lg:max-w-md">
              <ProductGallery
                key={String(product.id)}
                gallery={product.gallery}
              />
            </div>

            <div className="min-w-0 lg:flex-1">
              <ProductPurchasePanel
                key={String(product.id)}
                product={product}
              />
            </div>
          </div>
        </div>

        <ProductDetails product={product} />

        <div className="border-t py-10 md:py-14">
          <ProductReviews key={String(product.id)} productId={product.id} />
        </div>

        <RelatedProducts category={category} products={related} />
      </div>
    </article>
  );
}

export function ProductPage(props: ProductPageProps) {
  return (
    <Suspense fallback={<ProductPageSkeleton />}>
      <ProductContent {...props} />
    </Suspense>
  );
}
