import { cmsOperations } from "@repo/contracts/cms";
import { createCMSLoggingPlugin } from "@repo/observability";

import { createCMSClient } from "@nexload-sdk/payload-operations/cms";
import { timeoutPlugin } from "@nexload-sdk/payload-operations/plugins/timeout";
import "server-only";

import { upstreamTimeoutMs } from "./_upstream-timeout.constants";
import { webEnv } from "./env.constants.server";
import { webLogger } from "./logging.service.server";

export const cms = createCMSClient({
  basePath: "/commerce",
  operations: cmsOperations,
  payload: { baseURL: new URL("/api", webEnv.cmsUrl).toString() },
  plugins: [
    createCMSLoggingPlugin({
      logger: webLogger("cms-transport"),
      name: "web",
    }),
    timeoutPlugin({ timeout: upstreamTimeoutMs }),
  ],
});
