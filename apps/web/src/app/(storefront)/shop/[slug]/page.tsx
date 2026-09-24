import { ProductPage } from "@/modules/shop";
import { getProduct } from "@/modules/shop/server";

import type { Metadata } from "next";

type ProductRouteProps = { params: Promise<{ slug: string }> };

export async function generateMetadata({
  params,
}: ProductRouteProps): Promise<Metadata> {
  const { slug } = await params;

  const product = await getProduct(slug).catch(() => null);

  if (!product) return {};

  const description = `${product.title} در فروشگاه کلاهت‌باکس؛ مشاهده مدل‌ها، موجودی و قیمت تکی و تعدادی.`;

  return {
    alternates: { canonical: `/shop/${product.slug}` },
    description,
    openGraph: {
      description,
      images: product.image
        ? [{ alt: product.image.alt, url: product.image.url }]
        : undefined,
      title: product.title,
      type: "website",
      url: `/shop/${product.slug}`,
    },
    title: product.title,
    twitter: {
      card: product.image ? "summary_large_image" : "summary",
      description,
      images: product.image ? [product.image.url] : undefined,
      title: product.title,
    },
  };
}

export default ProductPage;
