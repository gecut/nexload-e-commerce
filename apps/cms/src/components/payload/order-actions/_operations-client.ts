import { cmsOperations } from "@repo/contracts/cms";

import { createOperationsClient } from "@nexload-sdk/payload-operations/client";

/** Calls the CMS order and refund operations from the admin panel with the staff session cookie of this origin. */
export function orderOperationsClient() {
  return createOperationsClient({
    basePath: "/commerce",
    baseURL: `${window.location.origin}/api`,
    operations: cmsOperations,
  });
}
