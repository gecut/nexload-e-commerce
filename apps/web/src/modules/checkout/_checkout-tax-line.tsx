import { Money } from "@/shared/ui/money";

import type { CheckoutPreview } from "./_checkout-state";

export type CheckoutTaxLineProps = Pick<
  CheckoutPreview,
  "taxAmount" | "taxIncludedInPrices"
>;

/** The VAT row of the payment summary; nothing when no tax applies. */
export function CheckoutTaxLine({
  taxAmount,
  taxIncludedInPrices,
}: CheckoutTaxLineProps) {
  if (taxAmount <= 0) return null;

  return (
    <div className="flex justify-between gap-3">
      <dt className="text-muted">
        مالیات بر ارزش افزوده
        {taxIncludedInPrices ? (
          <span className="type-caption mt-1 block">
            در قیمت‌ها لحاظ شده است
          </span>
        ) : null}
      </dt>
      <dd className="font-semibold">
        <Money amount={taxAmount} />
      </dd>
    </div>
  );
}
