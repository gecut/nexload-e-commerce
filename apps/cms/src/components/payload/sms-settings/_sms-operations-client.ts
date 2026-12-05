import { cmsOperations } from "@repo/contracts/cms";

import { createOperationsClient } from "@nexload-sdk/payload-operations/client";

/** Calls the CMS operations from the admin panel with the admin session cookie of this origin. */
export function smsOperationsClient() {
  return createOperationsClient({
    basePath: "/commerce",
    baseURL: `${window.location.origin}/api`,
    operations: cmsOperations,
  });
}
