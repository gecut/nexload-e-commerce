import { createCMSLoggingPlugin } from "@repo/observability";

import { createOperationsClient } from "@nexload-sdk/payload-operations/client";
import { paymentContract } from "@nexload-sdk/payment";

import { apiEnv } from "../../shared/lib/env.constants";
import { currentLogger, currentTraceId } from "../../shared/lib/logging.service";

/**
 * Operations client for the payment SDK contract, authenticated with the payment service token (CMS `/api/operations`).
 * It has no timeout of its own: the payment server ends each call after `cmsTimeoutMs`.
 */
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
    })
  ],
});
