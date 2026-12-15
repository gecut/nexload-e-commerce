import type { PaymentHandlers } from "./payment.types";

import { describeAttemptHandler } from "./_describe-attempt.operations";
import { rejectRefundHandler, settleRefundHandler } from "./_refund.operations";
import { resolveInvoiceHandler } from "./_resolve-invoice.operations";

export const paymentHandlers: PaymentHandlers = {
  describeAttempt: describeAttemptHandler,

  rejectRefund: rejectRefundHandler,

  resolveInvoice: resolveInvoiceHandler,

  settleRefund: settleRefundHandler,
};
