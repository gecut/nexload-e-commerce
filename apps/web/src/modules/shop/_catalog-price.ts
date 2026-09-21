export const RIALS_PER_TOMAN = 10;
export const PRICE_SLIDER_STEP_TOMAN = 50_000;

const tomanFormatter = new Intl.NumberFormat("fa-IR", {
  maximumFractionDigits: 0,
});

type PriceSliderValuesInput = {
  maximumAvailablePrice: number;
  maximumPrice?: number;
  minimumPrice?: number;
};

export function tomanFromRials(value: number): number {
  return value / RIALS_PER_TOMAN;
}

export function rialsFromTomans(value: number): number {
  return value * RIALS_PER_TOMAN;
}

export function formatTomanFromRials(value: number): string {
  return `${tomanFormatter.format(tomanFromRials(value))} تومان`;
}

export function priceSliderMaximumToman(
  maximumAvailablePrice: number,
  selectedMaximumPrice = 0,
): number {
  const highestPrice = Math.max(maximumAvailablePrice, selectedMaximumPrice, 0);
  return Math.max(
    PRICE_SLIDER_STEP_TOMAN,
    Math.ceil(tomanFromRials(highestPrice) / PRICE_SLIDER_STEP_TOMAN)
      * PRICE_SLIDER_STEP_TOMAN,
  );
}

export function priceSliderValues({
  maximumAvailablePrice,
  maximumPrice,
  minimumPrice,
}: PriceSliderValuesInput): [number, number] {
  const sliderMaximum = priceSliderMaximumToman(
    maximumAvailablePrice,
    maximumPrice,
  );
  const minimum = Math.min(
    sliderMaximum,
    Math.max(0, tomanFromRials(minimumPrice ?? 0)),
  );
  const maximum = Math.max(
    minimum,
    Math.min(sliderMaximum, tomanFromRials(maximumPrice ?? sliderMaximum * RIALS_PER_TOMAN)),
  );

  return [minimum, maximum];
}
