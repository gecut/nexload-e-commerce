import { cmsOperations } from "@repo/contracts/cms";
import { createCMSLoggingPlugin } from "@repo/observability";

import { createCMSClient } from "@nexload-sdk/payload-operations/cms";

import { operationTimeoutPlugin } from "./_operation-timeout.util";
import { apiEnv } from "./env.constants";
import { currentLogger, currentTraceId } from "./logging.service";

const baseURL = new URL(
  "/api", apiEnv.cmsUrl
).toString();

export const cms = createCMSClient({
  basePath: "/commerce",
  operations: cmsOperations,
  payload: {
    baseInit: {
      cache: "no-store",
      headers: apiEnv.cmsAuthorization
        ? { authorization: apiEnv.cmsAuthorization, }
        : {},
    },
    baseURL,
  },
  plugins: [
    createCMSLoggingPlugin({
      getTraceId: currentTraceId,
      logger: currentLogger("cms-transport"),
      name: "api",
    }),
    // A return request carries up to 15 MB of photos, and the CMS makes a new image of each.
    operationTimeoutPlugin({ longMs: 30_000, longOperations: ["returns.create"], timeoutMs: 5_000, })
  ],
});
