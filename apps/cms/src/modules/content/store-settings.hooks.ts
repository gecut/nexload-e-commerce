import type { GlobalBeforeValidateHook } from "payload";

import { trustBadgePairError } from "@repo/schema/content/store-settings";
import { APIError } from "payload";

// Validates the trust group as it will be stored: the incoming keys over the saved ones.
export const validateTrustBadgePairs: GlobalBeforeValidateHook = ({ data, originalDoc, }) => {
  const incoming: unknown = data?.trust;

  if (typeof incoming === "object" && incoming !== null) {
    const saved: unknown = originalDoc?.trust;
    const message = trustBadgePairError({
      ...(typeof saved === "object" ? saved : {}),
      ...incoming,
    },);

    if (message !== null) {
      throw new APIError(message, 400,);
    }
  }

  return data;
};
