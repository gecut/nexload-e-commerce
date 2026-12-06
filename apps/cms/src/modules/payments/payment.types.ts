import { type cmsOperations } from "@repo/contracts/cms";

import type { CMSOperationHandlers } from "@nexload-sdk/payload-operations/server";

export type PaymentHandlers = CMSOperationHandlers<typeof cmsOperations>["payments"];
export type PaymentErrors = Parameters<PaymentHandlers["prepareVerification"]>[0]["errors"];
