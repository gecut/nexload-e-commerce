import { createCMSLoggingPlugin } from "@repo/observability";

import { createOperationsClient } from "@nexload-sdk/payload-operations/client";
import { timeoutPlugin } from "@nexload-sdk/payload-operations/plugins/timeout";
import { smsContract } from "@nexload-sdk/sms";

import { apiEnv } from "../../shared/lib/env.constants";
import { currentLogger, currentTraceId } from "../../shared/lib/logging.service";

/** Operations client for the SMS SDK contract, authenticated with the SMS service token (CMS `/api/operations`). */
export const smsCmsClient = createOperationsClient({
  baseInit: { headers: { Authorization: `Bearer ${apiEnv.smsServiceToken}`, }, },
  baseURL: new URL(
    "/api", apiEnv.cmsUrl
  ).toString(),
  basePath: "/operations",
  operations: smsContract,
  plugins: [
    createCMSLoggingPlugin({
      getTraceId: currentTraceId,
      logger: currentLogger("sms-cms-transport"),
      name: "api",
    }),
    timeoutPlugin({ timeout: 5_000, }),
  ],
});
