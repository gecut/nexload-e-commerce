import Link from "next/link";
import { notFound } from "next/navigation";
import { Fragment, Suspense } from "react";

import { getSiteChrome } from "@/modules/content/server";
import { ProductReviews } from "@/modules/reviews";
import { loadProductReviews } from "@/modules/reviews/server";
import { logWebWarn } from "@/shared/lib/server";
import { Breadcrumbs } from "@/shared/ui";

import { ProductPageSkeleton } from "./_product.skeleton";
import { RelatedProducts } from "./_related-products.comp";
import { ShareLink } from "./_share-link.comp.client";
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

        {/* Gallery and buy column share the twelve columns evenly; the gallery stays in view. */}
        <div className="gap-block grid items-start lg:grid-cols-12">
          <div className="min-w-0 lg:sticky lg:top-28 lg:col-span-6">
            <ProductGallery
              key={String(product.id)}
              gallery={product.gallery}
              title={product.title}
            />
          </div>

          <div className="grid min-w-0 gap-6 lg:col-span-6">
            <header className="grid gap-2">
              <h1 className="type-section-title lg:type-page-title text-foreground wrap-anywhere">
                {product.title}
              </h1>
              <div className="text-muted type-caption flex flex-wrap items-center gap-x-3 gap-y-1">
                {product.categories.length > 0 ? (
                  <p>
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
                <ShareLink productTitle={product.title} />
              </div>
            </header>

            <ProductPurchasePanel
              key={String(product.id)}
              notes={chrome.productPage.purchaseNotes}
              product={product}
            />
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
