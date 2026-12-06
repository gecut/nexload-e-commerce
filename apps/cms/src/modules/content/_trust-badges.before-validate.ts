import type { GlobalBeforeValidateHook } from "payload";

import { trustBadgePairError } from "@repo/schema/content/store-settings";
import { APIError } from "payload";

// The trust group as it will be stored: the incoming keys over the saved ones. Null when the update carries no trust group.
export function mergedTrust(
  data: Record<string, unknown> | undefined,
  originalDoc: Record<string, unknown> | undefined,
): Record<string, unknown> | null {
  const incoming: unknown = data?.trust;

  if (typeof incoming !== "object" || incoming === null) {
    return null;
  }

  const saved: unknown = originalDoc?.trust;

  return {
    ...(typeof saved === "object" ? saved : {}),
    ...incoming,
  };
}

// Validates the trust group as it will be stored.
export const validateTrustBadgePairs: GlobalBeforeValidateHook = ({ data, originalDoc, }) => {
  const merged = mergedTrust(data, originalDoc,);

  if (merged !== null) {
    const message = trustBadgePairError(merged,);

    if (message !== null) {
      throw new APIError(message, 400,);
    }
  }

  return data;
};
