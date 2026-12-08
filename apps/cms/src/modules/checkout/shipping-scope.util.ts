import type { ShippingAvailability } from "@repo/schema/checkout/shipping-method";

import { match } from "ts-pattern";

export function isShippingMethodAvailableFor(
  method: { availableIn: ShippingAvailability },
  channel: "storefront" | "custom-order",
): boolean {
  return match(method.availableIn)
    .with("both", () => true)
    .with("storefront", () => channel === "storefront")
    .with("custom-order", () => channel === "custom-order")
    .exhaustive();
}
