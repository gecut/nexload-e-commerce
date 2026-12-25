import { cmsOperations } from "@repo/contracts/cms";

import { createOperationsClient } from "@nexload-sdk/payload-operations/client";

/** Calls the CMS operations from the admin panel with the staff session cookie of this origin. Only in the browser. */
export function panelOperationsClient() {
  return createOperationsClient({
    basePath: "/commerce",
    baseURL: `${window.location.origin}/api`,
    operations: cmsOperations,
  });
}

export type PanelOperationsClient = ReturnType<typeof panelOperationsClient>;
