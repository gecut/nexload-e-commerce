import { boltCapacity, CustomOrderPricingError } from "@repo/schema/custom-orders/pricing";

import { formatNumber } from "@nexload-sdk/persian/digits";

export const NO_RESULT = "حساب نشد. صفحه را دوباره باز کنید.";

/** How many hats one bolt gives, as the sentence of the page. */
export function hatsOfBolt(boltLengthCm: number, consumptionCm: number): string {
  try {
    return `${formatNumber(boltCapacity(boltLengthCm, consumptionCm))} کلاه از هر طاقه`;
  } catch (error) {
    return error instanceof CustomOrderPricingError && error.code === "INVALID_CAPACITY"
      ? "هیچ؛ این طاقه برای یک کلاه هم کافی نیست."
      : NO_RESULT;
  }
}
