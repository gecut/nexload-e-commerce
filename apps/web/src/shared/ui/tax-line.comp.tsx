import { Money } from "./money.comp";

export type TaxLineProps = {
  taxAmount: number;
  taxIncludedInPrices: boolean;
};

/** The VAT row of a payment summary, shared by the checkout and the order detail; nothing when no tax applies. */
export function TaxLine({ taxAmount, taxIncludedInPrices }: TaxLineProps) {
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
