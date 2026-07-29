import { createCMSClient } from "@nexload-sdk/payload-operations";
import { timeoutPlugin } from "@nexload-sdk/payload-operations/plugins/timeout";
import { cmsOperations } from "@repo/contracts/cms";

import { apiEnv } from "./env";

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
  plugins: [timeoutPlugin({ timeout: 5_000, })],
});
