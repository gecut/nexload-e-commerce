import type { PaymentRejectionReason } from "@repo/schema/payments/payment-rejection-reason";
import type { PayloadRequest } from "payload";

import { orderStatuses } from "@repo/schema/orders/order";
import { match, P } from "ts-pattern";
import * as z from "zod";

import type { InvoiceTarget } from "@/shared/lib";

/** An invoice `ref` the shop wrote (`invoiceRefOf`), read back into its target; anything else names no shop target. */
const invoiceRefSchema = z.object({
  refId: z.string().regex(/^\d{1,12}$/u)
    .transform(Number),
  type: z.enum(["order"]),
});

export function targetOfRef(ref: unknown): InvoiceTarget | null {
  const parsed = invoiceRefSchema.safeParse(ref);

  if (!parsed.success) return null;
  const { refId, type, } = parsed.data;

  return match(type)
    .with("order", (): InvoiceTarget => ({ orderId: refId, purpose: "full", targetType: "order", }))
    .exhaustive();
}

/**
 * Why a payment captured after its invoice ended was not accepted, from the target's status now: it closed
 * (expired, cancelled), it was already paid, or it still waits for this payment through a newer invoice.
 */
export async function lateRejection(req: PayloadRequest, target: InvoiceTarget): Promise<PaymentRejectionReason> {
  return match(target)
    .with({ targetType: "order", }, async ({ orderId, }) => {
      const order = await req.payload.findByID({ collection: "orders", depth: 0, id: orderId, overrideAccess: true, req, });

      return match(z.enum(orderStatuses).parse(order.status))
        .with("expired", () => "order-expired" as const)
        .with("cancelled", () => "order-cancelled" as const)
        .with("pending-payment", () => "session-expired" as const)
        .with(P.union("paid", "processing", "shipped", "delivered"), () => "order-already-paid" as const)
        .exhaustive();
    })
    .exhaustive();
}
