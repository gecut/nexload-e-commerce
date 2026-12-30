import type { DiscountAction } from "./discount-step.util";

/** The words on the button of a discount field, in the cart and in the checkout. */
export const discountButtonText: Record<DiscountAction, string> = {
  apply: "اعمال",
  change: "تغییر",
  remove: "حذف",
};
