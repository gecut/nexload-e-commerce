import { createServiceLogger } from "@repo/observability";

import { createPaymentServer, type PaymentServer } from "@nexload-sdk/payment/server";
import { mockAdapter } from "@nexload-sdk/payment/server/adapters";

import { apiEnv } from "../../shared/lib/env.constants";
import { paymentCmsClient } from "./_cms.adapter";
import { zibalAdapter } from "./zibal/zibal.adapter";

/**
 * The shop's payment server. Each attempt returns to `<PAYMENT_CALLBACK_URL>/<attemptId>`, and the browser then
 * lands on `PAYMENT_RESULT_URL`, which maps the attempt to the web result page.
 */
export const paymentServer: PaymentServer = createPaymentServer({
  adapters: [zibalAdapter, mockAdapter()],
  callbackUrl: apiEnv.paymentCallbackUrl,
  cms: paymentCmsClient,
  logger: createServiceLogger(
    "api", "payment"
  ),
  resultUrl: apiEnv.paymentResultUrl,
  sealPrivateKeys: [apiEnv.sealPrivateKey],
});
