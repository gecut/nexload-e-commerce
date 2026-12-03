import type { Metadata } from "next";

import { Suspense } from "react";

import { ProductPage } from "@/modules/shop";
import { getProduct } from "@/modules/shop/server";
import { getSeoSite, productSeo } from "@/shared/lib/seo.server";
import { JsonLdScript } from "@/shared/ui/json-ld-script";

type ProductRouteProps = { params: Promise<{ slug: string }> };

export async function generateMetadata({
  params,
}: ProductRouteProps): Promise<Metadata> {
  const { slug } = await params;

  const product = await getProduct(slug).catch(() => null);

  if (!product) return {};

  return productSeo(product, await getSeoSite()).metadata;
}

export default function ProductRoute(props: ProductRouteProps) {
  return (
    <>
      <Suspense fallback={null}>
        <JsonLdScript
          load={async () => {
            const { slug } = await props.params;

            return productSeo(await getProduct(slug), await getSeoSite()).jsonLd;
          }}
        />
      </Suspense>
      <ProductPage {...props} />
    </>
  );
}
