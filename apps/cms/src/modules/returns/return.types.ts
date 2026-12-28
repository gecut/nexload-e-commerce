import type { cmsOperations } from "@repo/contracts/cms";

import type { CMSOperationHandlers } from "@nexload-sdk/payload-operations/server";

export type ReturnHandlers = CMSOperationHandlers<typeof cmsOperations>["returns"];
