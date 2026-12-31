import type { PaymentAdapter } from "@nexload-sdk/payment";

import { mockAdapter, zibalAdapter } from "@nexload-sdk/payment/server/adapters";

/** The gateways the payment server talks to. The mock gateway accepts payments without any provider, so production has none. */
export function shopPaymentAdapters (nodeEnv: string): PaymentAdapter[] {
  return nodeEnv === "production" ? [zibalAdapter] : [zibalAdapter, mockAdapter()];
}
