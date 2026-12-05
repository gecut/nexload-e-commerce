import { z } from "zod";

import { normalizePersianLetters } from "@nexload-sdk/persian/text";
import { cardNumberSchema, shebaSchema } from "@nexload-sdk/persian/zod";

/** The trimmed length bounds of the account holder name. */
export const refundHolderNameBounds = { maxLength: 120, minLength: 2 } as const;

/**
 * Where the customer wants a pending refund paid: exactly one of a Sheba or a card number, plus the holder name.
 * The Sheba and card schemas are the persian ones that `canonicalSheba` and `canonicalCardNumber` wrap.
 * Values leave the schema in canonical form (`IR` + 24 digits, 16 ASCII digits, normalized Persian letters).
 */
export const refundDestinationInputSchema = z.object({
  cardNumber: cardNumberSchema().optional(),
  holderName: z.string()
    .trim()
    .transform((value) => normalizePersianLetters(value))
    .pipe(z.string().min(refundHolderNameBounds.minLength)
      .max(refundHolderNameBounds.maxLength)),
  sheba: shebaSchema().optional(),
}).refine(
  (value) => (value.sheba === undefined) !== (value.cardNumber === undefined),
  { message: "یکی از شماره شبا یا شماره کارت را وارد کنید.", path: ["sheba"], },
);

export type RefundDestinationInput = z.output<typeof refundDestinationInputSchema>;
