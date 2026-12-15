import type { PayloadRequest } from "payload";

import { customOrderInvoiceRefs, hasVerifyingInvoiceAttempt } from "@/shared/lib";

/**
 * Whether an SDK gateway verification of the custom order (deposit or balance) is running. Reads every attempt: the
 * lifecycle also runs in the scheduled expiry job and in the payment event handlers, which act for the system.
 */
export function hasVerifyingCustomOrderAttempt(req: PayloadRequest, customOrderId: number): Promise<boolean> {
  return hasVerifyingInvoiceAttempt(req, customOrderInvoiceRefs(customOrderId));
}
