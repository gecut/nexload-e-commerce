import { cmsOperations } from "@repo/contracts/cms";
import { createCMSLoggingPlugin } from "@repo/observability";

import { createCMSClient } from "@nexload-sdk/payload-operations/cms";
import { timeoutPlugin } from "@nexload-sdk/payload-operations/plugins/timeout";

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
    timeoutPlugin({ timeout: ({ operation, }) => (operation?.name === "returns.create" ? 30_000 : 5_000), })
  ],
});
