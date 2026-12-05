import { Chip } from "@heroui/react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { ProductReviews } from "@/modules/reviews";
import { loadProductReviews } from "@/modules/reviews/server";
import { logWebWarn } from "@/shared/lib/logging";
import { Breadcrumbs } from "@/shared/ui/breadcrumbs";

import { RelatedProducts } from "./_related-products";
import { ProductPageSkeleton } from "./_shop-skeleton";
import { getCatalog, getProduct } from "./catalog.server";
import { ProductDetails } from "./product-details";
import { ProductGallery } from "./product-gallery";
import { ProductPurchasePanel } from "./product-purchase-panel";

type ProductPageProps = {
  params: Promise<{ slug: string }>;
};

/** Up to four other products of the category; on failure the page renders without them, so the failure is logged here. */
async function loadRelatedProducts(categorySlug: string, productId: number | string) {
  const startedAt = performance.now();

  try {
    const result = await getCatalog({ category: categorySlug, page: 1, pageSize: 5 });

    return result.items.filter((item) => item.id !== productId).slice(0, 4);
  } catch (error) {
    logWebWarn(
      {
        component: "shop",
        durationMs: Math.round(performance.now() - startedAt),
        event: "shop.related_products.failed",
        productId,
      },
      error,
      "Related products unavailable; rendering without them",
    );

    return [];
  }
}

async function ProductContent({ params }: ProductPageProps) {
  const { slug } = await params;
  const product = await getProduct(slug).catch(() => null);

  if (!product) notFound();
  const category = product.categories[0];
  const [related, reviews] = await Promise.all([
    category ? loadRelatedProducts(category.slug, product.id) : [],
    loadProductReviews(product.id, 1),
  ]);

  return (
    <article className="pt-header-clear pb-section">
      <div className="site-container">
        <Breadcrumbs
          className="mb-6"
          items={[
            { label: "خانه", href: "/" },
            { label: "فروشگاه", href: "/shop" },
            ...(category
              ? [{ label: category.title, href: `/shop/c/${category.slug}` }]
              : []),
            { label: product.title },
          ]}
        />

        {/* Product Showcase Hero */}
        <div className="grid items-start gap-block lg:grid-cols-12">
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

              <h1 className="type-display tracking-tight text-foreground wrap-anywhere">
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
