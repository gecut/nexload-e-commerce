import * as z from "zod";

import { type DiscountScope, discountScopeSchema } from "./discount.entity";

const identifierSchema = z.number().int()
  .min(1)
  .max(Number.MAX_SAFE_INTEGER);
const moneySchema = z.number().int()
  .min(0)
  .max(Number.MAX_SAFE_INTEGER);
const usageCountSchema = z.number().int()
  .min(0)
  .max(Number.MAX_SAFE_INTEGER);
const usageLimitSchema = z.number().int()
  .min(1)
  .max(Number.MAX_SAFE_INTEGER)
  .nullable();
const dateTimeSchema = z.string().datetime({ offset: true, });

const discountDefinitionSchema = z.object({
  active: z.boolean(),
  basisPoints: z.number().int()
    .min(1)
    .max(10_000)
    .nullable(),
  categoryIds: z.array(identifierSchema),
  customerUsageCount: usageCountSchema,
  endsAt: dateTimeSchema,
  fixedAmount: moneySchema.nullable(),
  kind: z.enum([
    "fixed",
    "percentage"
  ]),
  maxDiscount: moneySchema.nullable(),
  minSubtotal: moneySchema,
  perCustomerLimit: usageLimitSchema,
  productIds: z.array(identifierSchema),
  scope: discountScopeSchema,
  startsAt: dateTimeSchema,
  totalUsageCount: usageCountSchema,
  usageLimit: usageLimitSchema,
}).strict()
  .superRefine((
    discount, context
  ) => {
    if (discount.kind === "fixed" && (discount.fixedAmount === null || discount.fixedAmount < 1)) {
      context.addIssue({ code: "custom", message: "Fixed discounts require a positive fixedAmount.", });
    }
    if (discount.kind === "percentage" && discount.basisPoints === null) {
      context.addIssue({ code: "custom", message: "Percentage discounts require basisPoints.", });
    }
    if (Date.parse(discount.endsAt) <= Date.parse(discount.startsAt)) {
      context.addIssue({ code: "custom", message: "Discount endsAt must be later than startsAt.", });
    }
  });

const discountEvaluationItemSchema = z.object({
  categoryIds: z.array(identifierSchema),
  lineTotal: moneySchema,
  productId: identifierSchema,
}).strict();

export const discountEvaluationInputSchema = z.object({
  discount: discountDefinitionSchema.nullable(),
  items: z.array(discountEvaluationItemSchema),
  now: dateTimeSchema,
}).strict();

export type DiscountEvaluationInput = z.infer<typeof discountEvaluationInputSchema>;

export const discountRejectionReasonSchema = z.enum([
  "inactive",
  "not-started",
  "expired",
  "usage-limit",
  "customer-usage-limit",
  "not-eligible",
  "minimum-subtotal"
]);

export type DiscountRejectionReason = z.infer<typeof discountRejectionReasonSchema>;

const discountEvaluationAmounts = {
  discountAmount: moneySchema,
  discountedSubtotal: moneySchema,
  eligibleSubtotal: moneySchema,
} as const;

export const discountEvaluationResultSchema = z.discriminatedUnion(
  "status", [
    z.object({
      ...discountEvaluationAmounts,
      scope: z.null(),
      status: z.literal("not-applied"),
    }).strict(),
    z.object({
      ...discountEvaluationAmounts,
      scope: discountScopeSchema,
      status: z.literal("applied"),
    }).strict(),
    z.object({
      ...discountEvaluationAmounts,
      reason: discountRejectionReasonSchema,
      scope: discountScopeSchema,
      status: z.literal("rejected"),
    }).strict()
  ]
);

export type DiscountEvaluationResult = z.infer<typeof discountEvaluationResultSchema>;

function sumMoney (values: number[]): number {
  let total = 0;

  for (const value of values) {
    total += value;
    if (!Number.isSafeInteger(total)) {
      throw new RangeError("Discount subtotal exceeds the safe integer range.");
    }
  }

  return total;
}

function isEligible (
  item: DiscountEvaluationInput["items"][number],
  discount: NonNullable<DiscountEvaluationInput["discount"]>
): boolean {
  if (discount.scope === "all") return true;
  if (discount.scope === "products") return discount.productIds.includes(item.productId);

  const targetCategories = new Set(discount.categoryIds);

  return item.categoryIds.some((categoryId) => targetCategories.has(categoryId));
}

function rejected (
  reason: DiscountRejectionReason,
  scope: DiscountScope,
  eligibleSubtotal: number,
  cartSubtotal: number
): DiscountEvaluationResult {
  return {
    status: "rejected",
    reason,
    scope,
    eligibleSubtotal,
    discountAmount: 0,
    discountedSubtotal: cartSubtotal,
  };
}

export function evaluateDiscount (unparsedInput: DiscountEvaluationInput): DiscountEvaluationResult {
  const input = discountEvaluationInputSchema.parse(unparsedInput);
  const cartSubtotal = sumMoney(input.items.map((item) => item.lineTotal));

  if (input.discount === null) {
    return {
      status: "not-applied",
      scope: null,
      eligibleSubtotal: 0,
      discountAmount: 0,
      discountedSubtotal: cartSubtotal,
    };
  }

  const discount = input.discount;

  if (!discount.active) return rejected(
    "inactive", discount.scope, 0, cartSubtotal
  );

  const now = Date.parse(input.now);

  if (now < Date.parse(discount.startsAt)) return rejected(
    "not-started", discount.scope, 0, cartSubtotal
  );
  if (now >= Date.parse(discount.endsAt)) return rejected(
    "expired", discount.scope, 0, cartSubtotal
  );
  if (discount.usageLimit !== null && discount.totalUsageCount >= discount.usageLimit) {
    return rejected(
      "usage-limit", discount.scope, 0, cartSubtotal
    );
  }
  if (discount.perCustomerLimit !== null && discount.customerUsageCount >= discount.perCustomerLimit) {
    return rejected(
      "customer-usage-limit", discount.scope, 0, cartSubtotal
    );
  }

  const eligibleSubtotal = sumMoney(input.items
    .filter((item) => isEligible(
      item, discount
    ))
    .map((item) => item.lineTotal));

  if (eligibleSubtotal === 0) return rejected(
    "not-eligible", discount.scope, eligibleSubtotal, cartSubtotal
  );
  if (eligibleSubtotal < discount.minSubtotal) return rejected(
    "minimum-subtotal", discount.scope, eligibleSubtotal, cartSubtotal
  );

  const calculatedAmount = discount.kind === "fixed"
    ? discount.fixedAmount ?? 0
    : Number(BigInt(eligibleSubtotal) * BigInt(discount.basisPoints ?? 0) / 10_000n);
  const afterMaximum = discount.maxDiscount === null
    ? calculatedAmount
    : Math.min(
      calculatedAmount, discount.maxDiscount
    );
  const discountAmount = Math.min(
    afterMaximum, eligibleSubtotal
  );

  return {
    status: "applied",
    scope: discount.scope,
    eligibleSubtotal,
    discountAmount,
    discountedSubtotal: cartSubtotal - discountAmount,
  };
}
