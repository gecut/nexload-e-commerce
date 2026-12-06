import type { PayloadRequest } from "payload";

import { quotePricingItems, toMedia } from "@/modules/catalog";
import { relationId } from "@/shared/lib";

import type {
  Cart,
  Product,
  ProductVariant,
} from "../../generated/payload-types";

export async function resolveCartPricing(req: PayloadRequest, cart: Cart) {
  const result = await req.payload.find({
    collection: "cart-items",
    depth: 2,
    overrideAccess: false,
    pagination: false,
    req,
    where: { cart: { equals: cart.id } },
  });

  const productIds = Array.from(
    new Set(
      result.docs.flatMap((item) => {
        if (typeof item.variant === "number") return [];
        const variant: ProductVariant = item.variant;

        if (typeof variant.product === "number") return [];

        return [variant.product.id];
      }),
    ),
  );

  const mediaResult =
    productIds.length > 0
      ? await req.payload.find({
          collection: "product-media",
          depth: 1,
          overrideAccess: false,
          pagination: false,
          req,
          sort: "sortOrder",
          where: { product: { in: productIds } },
        })
      : { docs: [] };

  const resolvedItems = result.docs.flatMap((item) => {
    if (typeof item.variant === "number") return [];
    const variant: ProductVariant = item.variant;

    if (typeof variant.product === "number") return [];
    const product: Product = variant.product;
    const primaryMediaDoc =
      mediaResult.docs.find(
        (m) => relationId(m.product) === product.id && m.isPrimary === true,
      ) ??
      mediaResult.docs.find((m) => relationId(m.product) === product.id);

    return [
      {
        item,
        product: {
          id: product.id,
          image: toMedia(primaryMediaDoc?.media, req.url),
          slug: product.slug,
          title: product.title,
        },
        variant,
      },
    ];
  });
  const quote = quotePricingItems(
    resolvedItems.map(({ item, variant }) => ({
      baseUnitPrice: variant.price,
      pricingTiers: variant.pricingTiers ?? [],
      quantity: item.quantity,
      variantId: variant.id,
    })),
  );
  const items = resolvedItems.map(({ item, product, variant }, index) => {
    const line = quote.lineQuotes[index];

    if (!line) throw new Error("PRICING_QUOTE_INCOMPLETE");
    const tierReference = (tier: typeof line.appliedTier) =>
      tier
        ? {
            discountBasisPoints: tier.discountBasisPoints,
            minimumQuantity: tier.minimumQuantity,
          }
        : null;

    return {
      appliedTier: tierReference(line.appliedTier),
      baseUnitPrice: line.baseUnitPrice,
      id: item.id,
      lineTotal: line.lineTotal,
      nextTier: tierReference(line.nextTier),
      pricingSource: line.pricingSource,
      product,
      quantity: item.quantity,
      savingsAmount: line.savingsPerUnit * item.quantity,
      unitPrice: line.effectiveUnitPrice,
      variant: {
        id: variant.id,
        sku: variant.sku,
        title: variant.title,
      },
    };
  });

  return {
    discountItems: resolvedItems.map(({ product }, index) => ({
      lineTotal: quote.lineQuotes[index]?.lineTotal ?? 0,
      productId: product.id,
    })),
    projection: {
      id: String(cart.id),
      items,
      subtotal: quote.subtotal,
    },
  };
}
