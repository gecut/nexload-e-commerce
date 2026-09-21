"use client";

import { Label, Slider } from "@heroui/react";

import { formatTomanFromRials, priceSliderMaximumToman, priceSliderValues, PRICE_SLIDER_STEP_TOMAN, rialsFromTomans } from "./_catalog-price";

type CatalogPriceFieldProps = {
  maximumAvailablePrice?: number;
  minimumPrice?: number | null;
  maximumPrice?: number | null;
  onChange?: (range: { min: number | null; max: number | null }) => void;
  disabled?: boolean;
};
export function CatalogPriceField({ maximumAvailablePrice, maximumPrice, minimumPrice, onChange = () => undefined, disabled }: CatalogPriceFieldProps) {
  const sliderMaximum = priceSliderMaximumToman(maximumAvailablePrice ?? 0, Math.max(maximumPrice ?? 0, minimumPrice ?? 0));
  const range = priceSliderValues({ maximumAvailablePrice: sliderMaximum * 10, maximumPrice: maximumPrice ?? undefined, minimumPrice: minimumPrice ?? undefined });
  return (
    <div className="grid gap-3" data-base-ui-swipe-ignore>
      <div className="flex items-center justify-between gap-3"><Label className="text-sm font-medium">بازه قیمت</Label><span className="text-muted text-sm leading-relaxed">تومان</span></div>
      <Slider aria-label="بازه قیمت به تومان" isDisabled={disabled || maximumAvailablePrice === undefined} maxValue={sliderMaximum} minValue={0} onChange={(value) => {
        if (!Array.isArray(value)) return;
        const [min, max] = value;
        if (min === undefined || max === undefined) return;
        onChange({ min: rialsFromTomans(min), max: max === sliderMaximum ? null : rialsFromTomans(max) });
      }} step={PRICE_SLIDER_STEP_TOMAN} value={range}>
        <Slider.Output className="text-muted text-sm leading-relaxed tabular-nums">{({ state }) => state.values.map((value) => formatTomanFromRials(rialsFromTomans(value))).join(" تا ")}</Slider.Output>
        <Slider.Track className="h-1.5" dir="ltr">{({ state }) => <>{state.values.map((_, index) => <Slider.Thumb key={index} index={index} />)}</>}</Slider.Track>
      </Slider>
      {maximumAvailablePrice === undefined ? <p className="text-muted text-sm leading-relaxed">بازه قیمت در دسترس نیست.</p> : null}
    </div>
  );
}
