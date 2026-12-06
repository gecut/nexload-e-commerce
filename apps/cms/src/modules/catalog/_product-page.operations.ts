import { quoteVariantPricing } from "@repo/schema";

import type { ProductVariant } from "../../generated/payload-types";
import type { CatalogHandlers } from "./product.types";

import { toCatalogCategory, toCatalogTag } from "./_taxonomy.mapper";
import { toMedia } from "./media.mapper";
import { toProductCard } from "./product-card.mapper";

function populatedRelation<T extends { id: number }>(value: number | T): T | null {
  return typeof value === "number" ? null : value;
}

function productPricingTiers(variant: ProductVariant) {
  const pricingTiers = variant.pricingTiers ?? [];

  return pricingTiers.map((tier) => {
    const quote = quoteVariantPricing([{
      baseUnitPrice: variant.price,
      pricingTiers,
      quantity: tier.minimumQuantity,
      variantId: variant.id,
    }]);

    return {
      ...tier,
      unitPrice: quote.lineQuotes[0]?.effectiveUnitPrice ?? variant.price,
    };
  });
}

export const getProductPageHandler: CatalogHandlers["getProductPage"] = async ({ errors, input, req, }) => {
  const products = await req.payload.find({
    collection: "products",
    depth: 0,
    limit: 1,
    overrideAccess: false,
    req,
    where: {
      and: [
        { slug: { equals: input.slug, }, },
        { status: { equals: "published", }, }
      ],
    },
  });
  const product = products.docs[0];

  if (!product) throw errors.NOT_FOUND();

  const [variantsResult, mediaResult, categoryLinks, tagLinks] = await Promise.all([
    req.payload.find({
      collection: "product-variants",
      depth: 0,
      overrideAccess: false,
      pagination: false,
      req,
      sort: "price",
      where: {
        and: [
          { product: { equals: product.id, }, },
          { active: { equals: true, }, }
        ],
      },
    }),
    req.payload.find({
      collection: "product-media",
      depth: 1,
      limit: 100,
      overrideAccess: false,
      req,
      sort: "sortOrder",
      where: { product: { equals: product.id, }, },
    }),
    req.payload.find({
      collection: "product-categories",
      depth: 1,
      limit: 100,
      overrideAccess: false,
      req,
      where: { product: { equals: product.id, }, },
    }),
    req.payload.find({
      collection: "product-tags",
      depth: 1,
      limit: 100,
      overrideAccess: false,
      req,
      where: { product: { equals: product.id, }, },
    }),
  ]);
  const gallery = mediaResult.docs
    .map((item) => toMedia(item.media, req.url))
    .filter((item): item is NonNullable<typeof item> => item !== null);
  const card = toProductCard(
    product,
    variantsResult.docs,
    mediaResult.docs.find((item) => item.isPrimary === true)?.media,
    req.url,
  );

  return {
    ...card,
    categories: categoryLinks.docs.flatMap((link) => {
      const category = populatedRelation(link.category);

      return category ? [toCatalogCategory(category, req.url)] : [];
    }),
    description: product.description ?? null,
    gallery,
    tags: tagLinks.docs.flatMap((link) => {
      const tag = populatedRelation(link.tag);

      return tag ? [toCatalogTag(tag)] : [];
    }),
    variants: variantsResult.docs.map((variant) => ({
      active: variant.active ?? true,
      compareAtPrice: variant.compareAtPrice ?? null,
      id: variant.id,
      price: variant.price,
      pricingTiers: productPricingTiers(variant),
      sku: variant.sku,
      stockQuantity: variant.stockQuantity ?? 0,
      title: variant.title,
    })),
  };
};
