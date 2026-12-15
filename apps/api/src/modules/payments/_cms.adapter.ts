import { createCMSLoggingPlugin } from "@repo/observability";

import { createOperationsClient } from "@nexload-sdk/payload-operations/client";
import { timeoutPlugin } from "@nexload-sdk/payload-operations/plugins/timeout";
import { paymentContract } from "@nexload-sdk/payment";

import { apiEnv } from "../../shared/lib/env.constants";
import { currentLogger, currentTraceId } from "../../shared/lib/logging.service";

/** Operations client for the payment SDK contract, authenticated with the payment service token (CMS `/api/operations`). */
export const paymentCmsClient = createOperationsClient({
  baseInit: { headers: { Authorization: `Bearer ${apiEnv.paymentServiceToken}`, }, },
  baseURL: new URL(
    "/api", apiEnv.cmsUrl
  ).toString(),
  basePath: "/operations",
  operations: paymentContract,
  plugins: [
    createCMSLoggingPlugin({
      getTraceId: currentTraceId,
      logger: currentLogger("payment-cms-transport"),
      name: "api",
    }),
    timeoutPlugin({ timeout: 5_000, }),
  ],
});
