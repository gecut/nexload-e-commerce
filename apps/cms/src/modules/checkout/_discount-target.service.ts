import type { DiscountScope } from "@repo/schema";
import type { PayloadRequest } from "payload";

import { APIError } from "payload";

export type DiscountTargetKind = Exclude<DiscountScope, "all">;

export function discountRelationId(value: unknown): number {
  const id = typeof value === "number"
    ? value
    : value && typeof value === "object" && "id" in value
      ? (value as { id?: unknown }).id
      : undefined;

  if (typeof id !== "number" || !Number.isSafeInteger(id) || id < 1) {
    throw new APIError("این مورد برای این کد تخفیف قابل انتخاب نیست. آن را بردارید و مورد دیگری انتخاب کنید.", 400);
  }

  return id;
}

export function effectiveDiscountField(
  data: Record<string, unknown>,
  originalDoc: Record<string, unknown> | undefined,
  field: string,
): unknown {
  return Object.hasOwn(data, field) ? data[field] : originalDoc?.[field];
}

export function discountTargetCollection(kind: DiscountTargetKind): "discount-products" | "discount-categories" {
  return kind === "products" ? "discount-products" : "discount-categories";
}

export async function countDiscountTargets(
  req: PayloadRequest,
  collection: "discount-products" | "discount-categories",
  discountId: number,
): Promise<number> {
  const result = await req.payload.count({
    collection,
    overrideAccess: false,
    req,
    user: req.user,
    where: { discount: { equals: discountId, }, },
  });

  return result.totalDocs;
}
