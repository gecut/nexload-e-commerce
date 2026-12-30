import type { Metadata } from "next";

import { Suspense } from "react";

import { getStorefrontSeoSite } from "@/modules/content/server";
import { getSeoSite, productSeo } from "@/shared/lib/server";
import { JsonLdScript } from "@/shared/ui/server";

import { ProductPage } from "./product.page.server";
import { getProduct } from "./storefront.service.server";

type ProductRouteProps = { params: Promise<{ slug: string }> };

export async function generateProductRouteMetadata({
  params,
}: ProductRouteProps): Promise<Metadata> {
  const { slug } = await params;

  const product = await getProduct(slug);

  if (!product) return {};

  // Metadata takes `getSeoSite` (no sameAs needed); the JSON-LD below takes `getStorefrontSeoSite` for the sameAs. Do not swap them.
  return productSeo(product, await getSeoSite()).metadata;
}

export function ProductRoutePage(props: ProductRouteProps) {
  return (
    <>
      <Suspense fallback={null}>
        <JsonLdScript
          input={props.params}
          load={async ({ slug }) => {
            const product = await getProduct(slug);

            return product && productSeo(product, await getStorefrontSeoSite()).jsonLd;
          }}
        />
      </Suspense>
      <ProductPage {...props} />
    </>
  );
}
