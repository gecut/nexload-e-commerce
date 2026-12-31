import { match } from "ts-pattern";
import * as z from "zod";

/** What a payment pays for. Each target type allows only its own purposes and names only its own relation. */
export type PaymentTarget = { targetType: "order"; orderId: number; purpose: "full" };

/** The stored target fields of a payment; a relation is an id (`depth: 0`) or a populated document. */
export type PaymentTargetFields = {
  order?: number | { id: number } | null;
  purpose?: string | null;
  targetType?: string | null;
};

const relationIdSchema = z.union([
  z.number().int().safe().positive(),
  z.object({ id: z.number().int().safe().positive() }).transform(({ id }) => id),
]);

const paymentTargetFieldsSchema = z.discriminatedUnion("targetType", [
  z.object({
    order: relationIdSchema,
    purpose: z.literal("full"),
    targetType: z.literal("order"),
  }),
]);

/**
 * The target of a payment. Throws when the fields name no whole target: an unknown type, a purpose the type does not
 * allow, or a missing relation.
 */
export function paymentTargetOf(doc: PaymentTargetFields): PaymentTarget {
  const parsed = paymentTargetFieldsSchema.safeParse(doc);

  if (!parsed.success) throw new Error("INVALID_PAYMENT_TARGET", { cause: parsed.error });

  return match(parsed.data)
    .with({ targetType: "order" }, ({ order, purpose }): PaymentTarget => ({ orderId: order, purpose, targetType: "order" }))
    .exhaustive();
}
