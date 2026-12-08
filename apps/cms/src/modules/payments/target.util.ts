import { type CustomOrderPaymentPurpose, customOrderPaymentPurposeSchema } from "@repo/contracts/custom-orders";
import { match } from "ts-pattern";
import { z } from "zod";

/** What a payment pays for. Each target type allows only its own purposes and names only its own relation. */
export type PaymentTarget =
  | { targetType: "order"; orderId: number; purpose: "full" }
  | { targetType: "custom-order"; customOrderId: number; purpose: CustomOrderPaymentPurpose };

/** The stored target fields of a payment; a relation is an id (`depth: 0`) or a populated document. */
export type PaymentTargetFields = {
  customOrder?: number | { id: number } | null;
  order?: number | { id: number } | null;
  purpose?: string | null;
  targetType?: string | null;
};

const relationIdSchema = z.union([
  z.number().int().safe().positive(),
  z.object({ id: z.number().int().safe().positive() }).transform(({ id }) => id),
]);
const absentRelationSchema = z.null().optional();

const paymentTargetFieldsSchema = z.discriminatedUnion("targetType", [
  z.object({
    customOrder: absentRelationSchema,
    order: relationIdSchema,
    purpose: z.literal("full"),
    targetType: z.literal("order"),
  }),
  z.object({
    customOrder: relationIdSchema,
    order: absentRelationSchema,
    purpose: customOrderPaymentPurposeSchema,
    targetType: z.literal("custom-order"),
  }),
]);

/**
 * The target of a payment. Throws when the fields mix targets: a purpose the target type does not allow,
 * a missing relation, or a relation of the other target type.
 */
export function paymentTargetOf(doc: PaymentTargetFields): PaymentTarget {
  const parsed = paymentTargetFieldsSchema.safeParse(doc);

  if (!parsed.success) throw new Error("INVALID_PAYMENT_TARGET", { cause: parsed.error });

  return match(parsed.data)
    .with({ targetType: "order" }, ({ order, purpose }): PaymentTarget => ({ orderId: order, purpose, targetType: "order" }))
    .with({ targetType: "custom-order" }, ({ customOrder, purpose }): PaymentTarget => ({
      customOrderId: customOrder,
      purpose,
      targetType: "custom-order",
    }))
    .exhaustive();
}
