import type { ProductPricingLineQuote } from "@repo/contracts/product-pricing";

import { saleDiscountPercent } from "@repo/contracts/product-pricing";
import { match } from "ts-pattern";

import { formatNumber } from "@/shared/lib";
import { TomanIcon } from "@/shared/ui";

export type UnitPriceProps = Pick<ProductPricingLineQuote, "baseUnitPrice" | "pricingSource"> & {
  unitPrice: number;
};

type SavingProps = { percent: number; pricingSource: UnitPriceProps["pricingSource"] };

/**
 * A sale is a moment, so it takes the event tone; a quantity price is always there and stays in the brand colour. The
 * number stands alone beside the struck price: with a word the line wraps on a phone, and the stepper under it moves
 * while the customer presses it.
 */
function Saving({ percent, pricingSource }: SavingProps) {
  return match(pricingSource)
    .with("base", () => null)
    .with("sale", () => (
      <span className="tone-event rounded-soft-sm type-label px-2 py-0.5 font-semibold">
        {formatNumber(percent)}٪<span className="sr-only"> تخفیف</span>
      </span>
    ))
    .with("tier", () => (
      <span className="text-accent font-semibold">
        {formatNumber(percent)}٪<span className="sr-only"> تخفیف تعداد</span>
      </span>
    ))
    .exhaustive();
}

/**
 * What one unit costs, as one term of a `dl`: the price, and the normal price struck through beside the saving. The
 * number is keyed by its value, so a new price fades in instead of snapping (`.price-swap` in globals.css).
 */
export function UnitPrice({ baseUnitPrice, pricingSource, unitPrice }: UnitPriceProps) {
  const percent = saleDiscountPercent(baseUnitPrice, unitPrice);

  return (
    <div className="grid content-start gap-1">
      <dt className="text-muted type-caption">قیمت هر عدد</dt>
      <dd className="text-foreground flex items-baseline gap-1">
        <span key={unitPrice} className="price-swap type-section-title font-semibold tabular-nums">
          {formatNumber(unitPrice)}
        </span>
        <TomanIcon aria-label="تومان" className="text-muted size-4 self-center" />
      </dd>
      {unitPrice < baseUnitPrice ? (
        <dd className="type-caption flex flex-wrap items-center gap-x-2 gap-y-1">
          <del className="text-muted tabular-nums">
            <span className="sr-only">قیمت پیش از تخفیف </span>
            {formatNumber(baseUnitPrice)}
          </del>
          {percent === null ? null : <Saving percent={percent} pricingSource={pricingSource} />}
        </dd>
      ) : null}
    </div>
  );
}
