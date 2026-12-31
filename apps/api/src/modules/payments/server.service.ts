import { createServiceLogger } from "@repo/observability";

import { createPaymentServer, type PaymentServer } from "@nexload-sdk/payment/server";

import { apiEnv } from "../../shared/lib/env.constants";
import { paymentCmsClient } from "./_cms.adapter";
import { shopPaymentAdapters } from "./_gateway-adapters.util";

const ADAPTER_TIMEOUT_MS = 15_000;
const CMS_TIMEOUT_MS = 5_000;

/**
 * How long the start and callback routes may stay silent. A callback is at most two gateway calls and three CMS calls;
 * a start is one gateway call and five CMS calls, which is less. The rest is room for the answer.
 */
export const PAYMENT_IDLE_TIMEOUT_SECONDS = (2 * ADAPTER_TIMEOUT_MS + 3 * CMS_TIMEOUT_MS) / 1_000 + 5;

/**
 * The shop's payment server. Each attempt returns to `<PAYMENT_CALLBACK_URL>/<attemptId>`, and the browser then
 * lands on `PAYMENT_RESULT_URL`, which maps the attempt to the web result page.
 */
export const paymentServer: PaymentServer = createPaymentServer({
  adapters: shopPaymentAdapters(apiEnv.nodeEnv),
  adapterTimeoutMs: ADAPTER_TIMEOUT_MS,
  callbackUrl: apiEnv.paymentCallbackUrl,
  cms: paymentCmsClient,
  cmsTimeoutMs: CMS_TIMEOUT_MS,
  logger: createServiceLogger(
    "api", "payment"
  ),
  resultUrl: apiEnv.paymentResultUrl,
  sealPrivateKeys: [apiEnv.sealPrivateKey],
});
