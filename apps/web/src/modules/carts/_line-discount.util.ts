import { saleDiscountPercent } from "@repo/contracts/product-pricing";
import { match } from "ts-pattern";

import { formatNumber } from "@/shared/lib";

import type { CartItemData } from "./_state.service";

/** Why a cart line costs less than its normal price, in words; null while it costs the normal price. */
export function lineDiscountText({
  baseUnitPrice,
  pricingSource,
  unitPrice,
}: Pick<CartItemData, "baseUnitPrice" | "pricingSource" | "unitPrice">): null | string {
  const percent = saleDiscountPercent(baseUnitPrice, unitPrice);
  const amount = percent === null ? "" : `${formatNumber(percent)}٪ `;

  return match(pricingSource)
    .with("base", () => null)
    .with("sale", () => `${amount}حراج`)
    .with("tier", () => `${amount}تخفیف تعداد`)
    .exhaustive();
}
