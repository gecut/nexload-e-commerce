import { createServiceLogger } from "@repo/observability";

import { createPaymentServer, type PaymentServer } from "@nexload-sdk/payment/server";

import { apiEnv } from "../../shared/lib/env.constants";
import { paymentCmsClient } from "./_cms.adapter";
import { shopPaymentAdapters } from "./_gateway-adapters.util";

/**
 * The shop's payment server. Each attempt returns to `<PAYMENT_CALLBACK_URL>/<attemptId>`, and the browser then
 * lands on `PAYMENT_RESULT_URL`, which maps the attempt to the web result page.
 */
export const paymentServer: PaymentServer = createPaymentServer({
  adapters: shopPaymentAdapters(apiEnv.nodeEnv),
  callbackUrl: apiEnv.paymentCallbackUrl,
  cms: paymentCmsClient,
  logger: createServiceLogger(
    "api", "payment"
  ),
  resultUrl: apiEnv.paymentResultUrl,
  sealPrivateKeys: [apiEnv.sealPrivateKey],
});
