import { createCMSClient } from "@nexload-sdk/payload-operations";
import { timeoutPlugin } from "@nexload-sdk/payload-operations/plugins/timeout";
import { cmsOperations } from "@repo/contracts/cms";
import "server-only";

import { webEnv } from "./env.server";

export const cms = createCMSClient({
  basePath: "/commerce",
  operations: cmsOperations,
  payload: { baseURL: new URL("/api", webEnv.cmsUrl).toString() },
  plugins: [timeoutPlugin({ timeout: 5_000 })],
});
