import type { PaymentRejectionReason } from "@repo/schema/payments/payment-rejection-reason";
import type { PayloadRequest } from "payload";

import { customOrderStatuses } from "@repo/schema/custom-orders/custom-order";
import { orderStatuses } from "@repo/schema/orders/order";
import { match, P } from "ts-pattern";
import { z } from "zod";

import type { InvoiceTarget } from "@/shared/lib";

/** An invoice `ref` the shop wrote (`invoiceRefOf`), read back into its target; anything else names no shop target. */
const invoiceRefSchema = z.object({
  refId: z.string().regex(/^\d{1,12}$/u)
    .transform(Number),
  type: z.enum(["order", "custom-order-deposit", "custom-order-balance"]),
});

export function targetOfRef(ref: unknown): InvoiceTarget | null {
  const parsed = invoiceRefSchema.safeParse(ref);

  if (!parsed.success) return null;
  const { refId, type, } = parsed.data;

  return match(type)
    .with("order", (): InvoiceTarget => ({ orderId: refId, purpose: "full", targetType: "order", }))
    .with("custom-order-deposit", (): InvoiceTarget => ({ customOrderId: refId, purpose: "deposit", targetType: "custom-order", }))
    .with("custom-order-balance", (): InvoiceTarget => ({ customOrderId: refId, purpose: "balance", targetType: "custom-order", }))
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
    .with({ targetType: "custom-order", }, async ({ customOrderId, purpose, }) => {
      const customOrder = await req.payload.findByID({
        collection: "custom-orders",
        depth: 0,
        id: customOrderId,
        overrideAccess: true,
        req,
      });
      const status = z.enum(customOrderStatuses).parse(customOrder.status);

      return match({ purpose, status, })
        .with({ status: "expired", }, () => "order-expired" as const)
        .with({ status: "cancelled", }, () => "order-cancelled" as const)
        // The purpose is still due: the customer paid through an ended invoice and may pay again.
        .with({ purpose: "deposit", status: "awaiting-deposit", }, { purpose: "balance", status: "awaiting-balance", }, () => "session-expired" as const)
        .with(
          { purpose: "deposit", status: P.union("deposit-paid", "design-review", "in-production", "awaiting-balance", "ready-to-ship", "shipped", "delivered"), },
          { purpose: "balance", status: P.union("ready-to-ship", "shipped", "delivered"), },
          () => "order-already-paid" as const,
        )
        // A balance before production ends is not due yet and nothing paid it. The reason set has no `not-payable`;
        // `session-expired` ("this payment is no longer valid") is the closest one the result page reads.
        .with(
          { purpose: "balance", status: P.union("awaiting-deposit", "deposit-paid", "design-review", "in-production"), },
          () => "session-expired" as const,
        )
        .exhaustive();
    })
    .exhaustive();
}
