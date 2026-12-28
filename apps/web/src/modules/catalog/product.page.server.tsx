import Link from "next/link";
import { notFound } from "next/navigation";
import { Fragment, Suspense } from "react";

import { getSiteChrome } from "@/modules/content/server";
import { ProductReviews } from "@/modules/reviews";
import { loadProductReviews } from "@/modules/reviews/server";
import { logWebWarn } from "@/shared/lib/server";
import { Breadcrumbs } from "@/shared/ui";

import { ProductView } from "./_product-view.comp.client";
import { ProductPageSkeleton } from "./_product.skeleton";
import { RelatedProducts } from "./_related-products.comp";
import { ProductDetails } from "./product-details.comp";
import { ProductGallery } from "./product-gallery.comp.client";
import { ProductPurchasePanel } from "./product-purchase-panel.comp.client";
import { getCatalog, getProduct } from "./storefront.service.server";

type ProductPageProps = {
  params: Promise<{ slug: string }>;
};

/** Up to four other products of the category; on failure the page renders without them, so the failure is logged here. */
async function loadRelatedProducts(
  categorySlug: string,
  productId: number | string,
) {
  const startedAt = performance.now();

  try {
    const result = await getCatalog({
      category: categorySlug,
      page: 1,
      pageSize: 5,
    });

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
  const [related, reviews, chrome] = await Promise.all([
    category ? loadRelatedProducts(category.slug, product.id) : [],
    loadProductReviews(product.id, 1),
    getSiteChrome(),
  ]);

  return (
    <article className="pt-header-clear pb-section">
      <ProductView key={String(product.id)} productId={product.id} />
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

        {/* The gallery takes about 40% of the row, capped at max-w-xl so it never dominates a wide */}
        {/* screen; the buy column is a filled card beside it (owner decision 2026-12-08). */}
        <div className="gap-block grid items-start lg:grid-cols-12">
          <div className="mx-auto w-full max-w-xl min-w-0 lg:sticky lg:top-header-sticky lg:col-span-5 lg:mx-0">
            <ProductGallery
              key={String(product.id)}
              gallery={product.gallery}
              title={product.title}
            />
          </div>

          {/* tone-on-soft lifts the chips, stepper and tier track to white on the grey card. */}
          <div className="bg-surface-secondary rounded-surface min-w-0 lg:col-span-7">
            <div className="tone-on-soft grid gap-6 p-5 lg:p-8">
              <header className="grid gap-2">
                <h1 className="type-section-title lg:type-page-title text-foreground wrap-anywhere">
                  {product.title}
                </h1>
                {product.categories.length > 0 ? (
                  <p className="text-muted type-caption">
                    {product.categories.map((item, index) => (
                      <Fragment key={String(item.id)}>
                        {index > 0 ? "، " : null}
                        <Link
                          className="pointer-fine:hover:text-foreground duration-fast ease-standard transition-colors"
                          href={`/shop/c/${item.slug}`}
                        >
                          {item.title}
                        </Link>
                      </Fragment>
                    ))}
                  </p>
                ) : null}
              </header>

              <ProductPurchasePanel
                key={String(product.id)}
                notes={chrome.productPage.purchaseNotes}
                product={product}
              />
            </div>
          </div>
        </div>

        <ProductDetails
          careGuide={chrome.productPage.careGuide}
          product={product}
        />

        {/* Reviews share the reading column of the description. */}
        <div className="mt-section lg:w-1/2">
          <ProductReviews
            key={String(product.id)}
            initial={reviews}
            productId={product.id}
          />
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
