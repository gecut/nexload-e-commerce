import { Chip } from "@heroui/react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { ProductReviews } from "@/modules/reviews";
import { loadProductReviews } from "@/modules/reviews/server";

import { RelatedProducts } from "./_related-products";
import { ProductPageSkeleton } from "./_shop-skeleton";
import { getCatalog, getProduct } from "./catalog.server";
import { ProductBreadcrumbs } from "./product-breadcrumbs";
import { ProductDetails } from "./product-details";
import { ProductGallery } from "./product-gallery";
import { ProductPurchasePanel } from "./product-purchase-panel";

type ProductPageProps = {
  params: Promise<{ slug: string }>;
};

async function ProductContent({ params }: ProductPageProps) {
  const { slug } = await params;
  const product = await getProduct(slug).catch(() => null);

  if (!product) notFound();
  const category = product.categories[0];
  const [related, reviews] = await Promise.all([
    category
      ? getCatalog({ category: category.slug, page: 1, pageSize: 5 })
          .then((result) =>
            result.items.filter((item) => item.id !== product.id).slice(0, 4),
          )
          .catch(() => [])
      : [],
    loadProductReviews(product.id, 1),
  ]);

  return (
    <article className="pt-24 pb-20 md:pt-28 md:pb-28">
      <div className="site-container">
        <ProductBreadcrumbs
          items={[
            { label: "فروشگاه", href: "/shop" },
            ...(category
              ? [{ label: category.title, href: `/shop/c/${category.slug}` }]
              : []),
            { label: product.title },
          ]}
        />

        {/* Product Showcase Hero */}
        <div className="grid items-start gap-8 lg:grid-cols-12 lg:gap-10 xl:gap-12">
          {/* Gallery Column (Sticky on Desktop) - Standard 5 cols */}
          <div className="min-w-0 lg:sticky lg:top-28 lg:col-span-5">
            <ProductGallery
              key={String(product.id)}
              gallery={product.gallery}
              title={product.title}
            />
          </div>

          {/* Identity & Purchase Panel Column - Standard 7 cols */}
          <div className="min-w-0 lg:col-span-7">
            <header className="mb-6 grid gap-3">
              <div className="flex flex-wrap items-center gap-2">
                {product.categories.map((item) => (
                  <Link
                    key={String(item.id)}
                    className="transition-opacity hover:opacity-85"
                    href={`/shop/c/${item.slug}`}
                  >
                    <Chip color="accent" size="sm" variant="soft">
                      <Chip.Label>{item.title}</Chip.Label>
                    </Chip>
                  </Link>
                ))}
                {product.hasTierPricing ? (
                  <Chip size="sm" variant="secondary">
                    <Chip.Label>قیمت تعدادی / پلکانی</Chip.Label>
                  </Chip>
                ) : null}
              </div>

              <h1 className="text-2xl font-black tracking-tight text-foreground sm:text-3xl lg:text-4xl wrap-anywhere">
                {product.title}
              </h1>
            </header>

            <ProductPurchasePanel
              key={String(product.id)}
              product={product}
            />
          </div>
        </div>

        {/* Tabs: Specifications & Rich Story */}
        <ProductDetails product={product} />

        {/* User Reviews */}
        <div className="border-t border-border/80 mt-12 py-10 md:mt-16 md:py-14">
          <ProductReviews key={String(product.id)} initial={reviews} productId={product.id} />
        </div>

        {/* Related Products */}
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
