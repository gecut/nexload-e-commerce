import type { customOrdersCmsContract } from "@repo/contracts/cms";

import type { CMSOperationHandlers } from "@nexload-sdk/payload-operations/server";

export type CustomOrderHandlers = CMSOperationHandlers<typeof customOrdersCmsContract>;
