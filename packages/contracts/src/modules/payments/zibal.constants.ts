import { z } from "zod";

import { defineAdapterDescriptor } from "@nexload-sdk/payment";

/**
 * Zibal as the payment SDK sees it: shared by CMS (method types) and API (adapter).
 * Zibal speaks Rial on every endpoint; the shop stores Toman and only the API adapter converts.
 */
export const zibalDescriptor = defineAdapterDescriptor({
  type: "zibal",
  unit: "IRR",
  credentials: z.object({ merchant: z.string().min(1) }),
  capabilities: { inquiry: true },
  timing: { verifyDeadlineMs: 1_200_000, reconcileAfterMs: 60_000 },
  requiresItems: false,
  testCredentials: (c) => c.merchant === "zibal",
});
