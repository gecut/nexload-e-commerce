"use client";

import { I18nProvider, Label, Slider } from "@heroui/react";
import { useState } from "react";

import { formatNumber } from "@/shared/lib/format";
import { TomanIcon } from "@/shared/ui/toman-icon";

import {
  priceSliderMaximumToman,
  priceSliderMinimumToman,
  priceSliderStepToman,
  priceSliderValues,
} from "./_catalog-price";

type CatalogPriceFieldProps = {
  minimumAvailablePrice?: number;
  maximumAvailablePrice?: number;
  minimumPrice?: number | null;
  maximumPrice?: number | null;
  onChange?: (range: { min: number | null; max: number | null }) => void;
  disabled?: boolean;
  hideHeader?: boolean;
};

export function CatalogPriceField({
  minimumAvailablePrice,
  maximumAvailablePrice,
  maximumPrice,
  minimumPrice,
  onChange = () => undefined,
  disabled,
  hideHeader = false,
}: CatalogPriceFieldProps) {
  const sliderMaximum = priceSliderMaximumToman(
    maximumAvailablePrice ?? 0,
    Math.max(maximumPrice ?? 0, minimumPrice ?? 0),
  );
  const sliderMinimum = Math.min(
    sliderMaximum,
    priceSliderMinimumToman(minimumAvailablePrice ?? 0, sliderMaximum),
  );
  const range = priceSliderValues({
    maximumAvailablePrice: sliderMaximum,
    maximumPrice: maximumPrice ?? undefined,
    minimumAvailablePrice: minimumAvailablePrice ?? 0,
    minimumPrice: minimumPrice ?? undefined,
  });

  const [inputMin, setInputMin] = useState<string>(
    minimumPrice !== null && minimumPrice !== undefined
      ? String(minimumPrice)
      : "",
  );
  const [inputMax, setInputMax] = useState<string>(
    maximumPrice !== null && maximumPrice !== undefined
      ? String(maximumPrice)
      : "",
  );

  const [prevMin, setPrevMin] = useState(minimumPrice);
  const [prevMax, setPrevMax] = useState(maximumPrice);

  if (minimumPrice !== prevMin) {
    setPrevMin(minimumPrice);
    setInputMin(
      minimumPrice !== null && minimumPrice !== undefined
        ? String(minimumPrice)
        : "",
    );
  }

  if (maximumPrice !== prevMax) {
    setPrevMax(maximumPrice);
    setInputMax(
      maximumPrice !== null && maximumPrice !== undefined
        ? String(maximumPrice)
        : "",
    );
  }

  const isCustomPrice = minimumPrice !== null || maximumPrice !== null;

  const handleMinBlur = () => {
    if (!inputMin) {
      onChange({ max: maximumPrice ?? null, min: null });

      return;
    }
    const val = Number(inputMin);

    if (!Number.isFinite(val) || val <= sliderMinimum) {
      onChange({ max: maximumPrice ?? null, min: null });
    } else {
      onChange({ max: maximumPrice ?? null, min: val });
    }
  };

  const handleMaxBlur = () => {
    if (!inputMax) {
      onChange({ max: null, min: minimumPrice ?? null });

      return;
    }
    const val = Number(inputMax);

    if (!Number.isFinite(val) || val >= sliderMaximum) {
      onChange({ max: null, min: minimumPrice ?? null });
    } else {
      onChange({ max: val, min: minimumPrice ?? null });
    }
  };

  return (
    <div className="grid gap-3" data-base-ui-swipe-ignore>
      {!hideHeader ? (
        <div className="flex items-center justify-between gap-3">
          <Label className="inline-flex items-center gap-1.5 type-label text-foreground">
            <span>بازه قیمت</span>
            <span className="sr-only">(به تومان)</span>
            <TomanIcon className="size-3.5 text-muted" />
          </Label>
          {isCustomPrice ? (
            <button
              className="cursor-pointer type-caption text-muted transition-colors hover:text-accent"
              onClick={() => onChange({ max: null, min: null })}
              type="button"
            >
              ریست قیمت
            </button>
          ) : null}
        </div>
      ) : null}

      <div className="grid grid-cols-2 gap-2.5">
        <div className="flex flex-col gap-1.5">
          <span className="inline-flex items-center gap-1 type-label font-semibold text-muted">
            <span>از</span>
            <span className="sr-only">(به تومان)</span>
            <TomanIcon className="size-3 text-muted" />
          </span>
          <input
            className="h-control-sm w-full rounded-control border border-border/70 bg-surface px-3 type-label font-semibold tabular-nums text-foreground outline-none transition-all focus:border-accent focus:ring-2 focus:ring-accent/20"
            disabled={disabled}
            onBlur={handleMinBlur}
            onChange={(e) => setInputMin(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter") handleMinBlur(); }}
            placeholder={formatNumber(sliderMinimum)}
            dir="ltr"
            inputMode="numeric"
            type="number"
            value={inputMin}
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <span className="inline-flex items-center gap-1 type-label font-semibold text-muted">
            <span>تا</span>
            <span className="sr-only">(به تومان)</span>
            <TomanIcon className="size-3 text-muted" />
          </span>
          <input
            className="h-control-sm w-full rounded-control border border-border/70 bg-surface px-3 type-label font-semibold tabular-nums text-foreground outline-none transition-all focus:border-accent focus:ring-2 focus:ring-accent/20"
            disabled={disabled}
            onBlur={handleMaxBlur}
            onChange={(e) => setInputMax(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter") handleMaxBlur(); }}
            placeholder={formatNumber(sliderMaximum)}
            dir="ltr"
            inputMode="numeric"
            type="number"
            value={inputMax}
          />
        </div>
      </div>

      <div className="px-2.5">
        <I18nProvider locale="fa-IR">
          <Slider
            aria-label="بازه قیمت به تومان"
            className="catalog-price-slider w-full py-2"
            dir="rtl"
          isDisabled={disabled || maximumAvailablePrice === undefined}
          maxValue={sliderMaximum}
          minValue={sliderMinimum}
          onChange={(value) => {
            if (!Array.isArray(value)) return;
            const [min, max] = value;

            if (min === undefined || max === undefined) return;
            onChange({
              max: max === sliderMaximum ? null : max,
              min: min === sliderMinimum ? null : min,
            });
          }}
          step={priceSliderStepToman(sliderMaximum)}
          value={range}
        >
          <Slider.Track className="relative my-3">
            {({ state }) => {
              const p0 = state.getThumbPercent(0);
              const p1 = state.getThumbPercent(1);
              const minPercent = Math.min(p0, p1) * 100;
              const maxPercent = Math.max(p0, p1) * 100;
              const widthPercent = Math.max(0, maxPercent - minPercent);

              return (
                <>
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute h-full rounded-full bg-accent"
                    style={{
                      insetInlineStart: `${minPercent}%`,
                      width: `${widthPercent}%`,
                    }}
                  />
                  {state.values.map((_, index) => (
                    <Slider.Thumb
                      key={index}
                      aria-label={index === 0 ? "حداقل قیمت" : "حداکثر قیمت"}
                      index={index}
                    />
                  ))}
                </>
              );
            }}
          </Slider.Track>
        </Slider>
        </I18nProvider>
      </div>

      <div className="flex items-center justify-between px-0.5 type-caption text-muted tabular-nums">
        <span className="inline-flex items-center gap-1">
          <span>{formatNumber(sliderMinimum)}</span>
          <span className="sr-only">تومان</span>
          <TomanIcon className="size-3 text-muted" />
        </span>
        <span className="inline-flex items-center gap-1">
          <span>{formatNumber(sliderMaximum)}</span>
          <span className="sr-only">تومان</span>
          <TomanIcon className="size-3 text-muted" />
        </span>
      </div>

      {maximumAvailablePrice === undefined ? (
        <p className="text-muted type-body">بازه قیمت در دسترس نیست.</p>
      ) : null}
    </div>
  );
}
