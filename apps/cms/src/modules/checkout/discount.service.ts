import type { DiscountEvaluationResult } from "@repo/schema";
import type { PayloadRequest } from "payload";

import {
  discountScopeSchema,
  evaluateDiscount,
  normalizedDiscountCodeSchema,
} from "@repo/schema";

import { lockDiscountForUpdate, relationId, writeCmsEvent } from "@/shared/lib";

import type { Discount } from "../../generated/payload-types";

type DiscountLine = {
  lineTotal: number
  productId: number
};

type ResolveDiscountEvaluationInput = {
  customerId: number | string
  discountCode?: string
  items: DiscountLine[]
  lockDiscount?: boolean
  now?: string
  req: PayloadRequest
};

type ScopedDiscount = Discount & {
  scope: "all" | "products" | "categories"
};

async function findDiscount(
  req: PayloadRequest,
  code: string,
  lockDiscount: boolean,
): Promise<ScopedDiscount | null> {
  const found = await req.payload.find({
    collection: "discounts",
    depth: 0,
    joins: false,
    limit: 1,
    overrideAccess: false,
    req,
    user: req.user,
    where: { code: { equals: code, }, },
  });
  const initial = found.docs[0];

  if (!initial) return null;
  if (!lockDiscount) {
    return { ...initial, scope: discountScopeSchema.parse(initial.scope), };
  }
  await lockDiscountForUpdate(req, initial.id);
  const locked = await req.payload.findByID({
    collection: "discounts",
    depth: 0,
    id: initial.id,
    joins: false,
    overrideAccess: false,
    req,
    user: req.user,
  });

  return { ...locked, scope: discountScopeSchema.parse(locked.scope), };
}

export async function resolveDiscountEvaluation({
  customerId,
  discountCode,
  items,
  lockDiscount = false,
  now = new Date().toISOString(),
  req,
}: ResolveDiscountEvaluationInput): Promise<{
  discount: ScopedDiscount | null
  result: DiscountEvaluationResult
}> {
  const code = discountCode === undefined
    ? null
    : normalizedDiscountCodeSchema.parse(discountCode);
  const discount = code === null ? null : await findDiscount(req, code, lockDiscount);
  const evaluateWithoutDiscount = () => evaluateDiscount({
    discount: null,
    items: items.map((item) => ({ ...item, categoryIds: [], })),
    now,
  });

  if (discount === null) {
    return { discount: null, result: evaluateWithoutDiscount(), };
  }
  if (!discount.kind) {
    // The panel asks for a kind, but the column allows none. For the customer such a row is a code that is switched off.
    writeCmsEvent(
      "warn",
      { discountId: discount.id, event: "checkout.discount.refused", reason: "kind-missing", },
      "Discount without a kind refused",
    );

    return {
      discount,
      result: { ...evaluateWithoutDiscount(), reason: "inactive", scope: discount.scope, status: "rejected", },
    };
  }

  const productIds = [...new Set(items.map(({ productId, }) => productId))];
  const targetCollection = discount.scope === "products"
    ? "discount-products"
    : discount.scope === "categories"
      ? "discount-categories"
      : null;
  // Payload transactions use one pg client; keep these batched queries sequential.
  const categoryLinks = await req.payload.find({
    collection: "product-categories",
    depth: 0,
    overrideAccess: false,
    pagination: false,
    req,
    user: req.user,
    where: { product: { in: productIds, }, },
  });
  const targetLinks = targetCollection === null
    ? { docs: [], }
    : await req.payload.find({
      collection: targetCollection,
      depth: 0,
      overrideAccess: false,
      pagination: false,
      req,
      user: req.user,
      where: { discount: { equals: discount.id, }, },
    });
  const totalUsage = await req.payload.count({
    collection: "discount-redemptions",
    overrideAccess: false,
    req,
    user: req.user,
    where: { discount: { equals: discount.id, }, },
  });
  const customerUsage = await req.payload.count({
    collection: "discount-redemptions",
    overrideAccess: false,
    req,
    user: req.user,
    where: {
      and: [
        { discount: { equals: discount.id, }, },
        { customer: { equals: customerId, }, },
      ],
    },
  });
  const categoriesByProduct = new Map<number, number[]>();

  for (const link of categoryLinks.docs) {
    const productId = relationId(link.product);
    const categoryId = relationId(link.category);
    const categoryIds = categoriesByProduct.get(productId) ?? [];
    categoryIds.push(categoryId);
    categoriesByProduct.set(productId, categoryIds);
  }
  const targetProductIds = discount.scope === "products"
    ? targetLinks.docs.map((link) => relationId((link as { product: number | { id: number } }).product))
    : [];
  const targetCategoryIds = discount.scope === "categories"
    ? targetLinks.docs.map((link) => relationId((link as { category: number | { id: number } }).category))
    : [];

  const result = evaluateDiscount({
    discount: {
      active: discount.active === true,
      basisPoints: discount.basisPoints ?? null,
      categoryIds: targetCategoryIds,
      customerUsageCount: customerUsage.totalDocs,
      endsAt: discount.endsAt,
      fixedAmount: discount.fixedAmount ?? null,
      kind: discount.kind,
      maxDiscount: discount.maxDiscount ?? null,
      minSubtotal: discount.minSubtotal,
      perCustomerLimit: discount.perCustomerLimit ?? null,
      productIds: targetProductIds,
      scope: discount.scope,
      startsAt: discount.startsAt,
      totalUsageCount: totalUsage.totalDocs,
      usageLimit: discount.usageLimit ?? null,
    },
    items: items.map((item) => ({
      ...item,
      categoryIds: categoriesByProduct.get(item.productId) ?? [],
    })),
    now,
  });

  return { discount, result, };
}
