export const PRICE_SLIDER_STEP_TOMAN = 5_000;

const tomanFormatter = new Intl.NumberFormat("fa-IR", {
  maximumFractionDigits: 0,
});

type PriceSliderValuesInput = {
  minimumAvailablePrice: number;
  maximumAvailablePrice: number;
  maximumPrice?: number;
  minimumPrice?: number;
};

export function formatToman(value: number): string {
  return `${tomanFormatter.format(value)} تومان`;
}

export function priceSliderStepToman(highestPriceToman: number): number {
  if (highestPriceToman <= 100_000) return 1_000;
  if (highestPriceToman <= 1_000_000) return 10_000;

  return 50_000;
}

export function priceSliderMaximumToman(
  maximumAvailablePrice: number,
  selectedMaximumPrice = 0,
): number {
  const highestPrice = Math.max(maximumAvailablePrice, selectedMaximumPrice, 0);
  const step = priceSliderStepToman(highestPrice);

  return Math.max(
    step,
    Math.ceil(highestPrice / step) * step,
  );
}

export function priceSliderMinimumToman(
  minimumAvailablePrice: number,
  highestPriceToman = 0,
): number {
  if (minimumAvailablePrice <= 0) return 0;
  const step = priceSliderStepToman(Math.max(highestPriceToman, minimumAvailablePrice));

  return Math.floor(minimumAvailablePrice / step) * step;
}

export function priceSliderValues({
  minimumAvailablePrice,
  maximumAvailablePrice,
  maximumPrice,
  minimumPrice,
}: PriceSliderValuesInput): [number, number] {
  const sliderMaximum = priceSliderMaximumToman(
    maximumAvailablePrice,
    maximumPrice,
  );
  const sliderMinimum = Math.min(
    sliderMaximum,
    priceSliderMinimumToman(minimumAvailablePrice, sliderMaximum),
  );
  const step = priceSliderStepToman(sliderMaximum);
  const rawMin = minimumPrice != null
    ? Math.max(sliderMinimum, Math.floor(minimumPrice / step) * step)
    : sliderMinimum;
  const minimum = Math.min(sliderMaximum, rawMin);
  const rawMax = maximumPrice != null
    ? Math.min(sliderMaximum, Math.ceil(maximumPrice / step) * step)
    : sliderMaximum;
  const maximum = Math.max(minimum, rawMax);

  return [minimum, maximum];
}
