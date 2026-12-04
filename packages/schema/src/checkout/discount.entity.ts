import { z } from "zod";

import { defineEntity, field } from "@nexload-sdk/payload-schema";

import { canonicalJalaliDate, canonicalMoney } from "../fields/semantic-fields";

export const discountScopeSchema = z.enum([
  "all",
  "products",
  "categories"
]);

export type DiscountScope = z.infer<typeof discountScopeSchema>;

export const discountEntity = defineEntity({
  name: "Discount",
  fields: {
    code: field.text({
      lowercase: true,
      payload: { index: true, unique: true, },
      required: true,
      trim: true,
    }),
    kind: field.select({
      values: [
        "fixed",
        "percentage"
      ] as const,
    }),
    fixedAmount: canonicalMoney(
      "fixedAmount", { nullable: true, }
    ),
    basisPoints: field.number({
      integer: true,
      maximum: 10_000,
      minimum: 1,
      nullable: true,
    }),
    minSubtotal: canonicalMoney("minSubtotal"),
    maxDiscount: canonicalMoney(
      "maxDiscount", { nullable: true, }
    ),
    startsAt: canonicalJalaliDate(
      "startsAt", { overrides: { index: true, required: true, }, }
    ),
    endsAt: canonicalJalaliDate(
      "endsAt", { overrides: { index: true, required: true, }, }
    ),
    usageLimit: field.number({ integer: true, minimum: 1, nullable: true, }),
    perCustomerLimit: field.number({ integer: true, minimum: 1, nullable: true, }),
    scope: field.select({
      defaultValue: "all",
      payload: { index: true, },
      required: true,
      values: discountScopeSchema.options,
    }),
    active: field.boolean({ defaultValue: false, payload: { index: true, }, }),
  },
});

export const discountPreviewSchema = discountEntity.schema(({ fields, z: schema, }) => schema
  .object({
    basisPoints: fields.basisPoints,
    code: fields.code,
    fixedAmount: fields.fixedAmount,
    kind: fields.kind,
  })
  .superRefine((
    value, context
  ) => {
    if (value.kind === "fixed" && (!value.fixedAmount || value.fixedAmount <= 0)) {
      context.addIssue({ code: "custom", message: "fixedAmount must be positive", });
    }
    if (value.kind === "percentage" && (!value.basisPoints || value.basisPoints <= 0)) {
      context.addIssue({ code: "custom", message: "basisPoints must be positive", });
    }
  }));

export const normalizedDiscountCodeSchema = z.string().trim()
  .toLowerCase()
  .min(1);
