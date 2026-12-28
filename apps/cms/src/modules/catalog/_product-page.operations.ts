import { quoteVariantPricing, toVariantSale } from "@repo/schema";

import { stockAlertsOffered } from "@/modules/stock-alerts";
import { relationId } from "@/shared/lib";

import type { Brand, ProductVariant } from "../../generated/payload-types";
import type { CatalogHandlers } from "./product.types";

import { announcedSale } from "./_announced-sale.util";
import { toCatalogCategory, toCatalogTag } from "./_taxonomy.mapper";
import { toMedia } from "./media.mapper";
import { toProductCard } from "./product-card.mapper";

function populatedRelation<T extends { id: number }>(value: number | T): T | null {
  return typeof value === "number" ? null : value;
}

/** The steps with their price from the normal price; the page compares it with the sale and shows the lower one. */
function productPricingTiers(variant: ProductVariant, now: Date) {
  const pricingTiers = variant.pricingTiers ?? [];

  return pricingTiers.map((tier) => {
    const quote = quoteVariantPricing([{
      baseUnitPrice: variant.price,
      pricingTiers,
      quantity: tier.minimumQuantity,
      sale: null,
      variantId: variant.id,
    }], now);

    return {
      ...tier,
      unitPrice: quote.lineQuotes[0]?.effectiveUnitPrice ?? variant.price,
    };
  });
}

function toBrand(brand: Brand, requestURL?: string) {
  return { id: brand.id, logo: toMedia(brand.logo, requestURL), slug: brand.slug, title: brand.title, };
}

type GetProductPageArgs = Parameters<CatalogHandlers["getProductPage"]>[0];

/** The product page with the prices of `now`, for a visitor: only a published product and its active variants. */
export async function productPageAt({ errors, input, req, }: GetProductPageArgs, now: Date) {
  const products = await req.payload.find({
    collection: "products",
    depth: 0,
    joins: false,
    limit: 1,
    overrideAccess: true,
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

  const [variantsResult, mediaResult, categoryLinks, tagLinks, brand, alertsOffered] = await Promise.all([
    req.payload.find({
      collection: "product-variants",
      depth: 0,
      // The access rule hides the sale from a visitor; `announcedSale` below decides what the page may know.
      overrideAccess: true,
      pagination: false,
      req,
      // The normal price, so a sale that starts does not move the models around.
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
    product.brand == null
      ? null
      : req.payload.findByID({
        collection: "brands",
        depth: 1,
        disableErrors: true,
        id: relationId(product.brand),
        overrideAccess: false,
        req,
      }),
    stockAlertsOffered(req),
  ]);
  const gallery = mediaResult.docs
    .map((item) => toMedia(item.media, req.url))
    .filter((item): item is NonNullable<typeof item> => item !== null);
  const card = toProductCard({
    brand,
    media: mediaResult.docs,
    now,
    product,
    requestURL: req.url,
    variants: variantsResult.docs,
  });

  return {
    ...card,
    asOf: now.toISOString(),
    brand: brand && toBrand(brand, req.url),
    categories: categoryLinks.docs.flatMap((link) => {
      const category = populatedRelation(link.category);

      return category ? [toCatalogCategory(category, req.url)] : [];
    }),
    description: product.description ?? null,
    gallery,
    // An empty text means the automatic one, as null does.
    seoDescription: product.seoDescription || null,
    seoTitle: product.seoTitle || null,
    stockAlertsOffered: alertsOffered,
    tags: tagLinks.docs.flatMap((link) => {
      const tag = populatedRelation(link.tag);

      return tag ? [toCatalogTag(tag)] : [];
    }),
    variants: variantsResult.docs.map((variant) => ({
      active: variant.active ?? true,
      id: variant.id,
      price: variant.price,
      pricingTiers: productPricingTiers(variant, now),
      sale: announcedSale(toVariantSale(variant), now),
      sku: variant.sku,
      stockQuantity: variant.stockQuantity ?? 0,
      title: variant.title,
    })),
  };
}

export const getProductPageHandler: CatalogHandlers["getProductPage"] = (args) => productPageAt(args, new Date());
