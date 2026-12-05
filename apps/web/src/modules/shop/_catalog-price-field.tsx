"use client";

import { I18nProvider, Label, Slider } from "@heroui/react";
import { useState } from "react";

import { formatNumber } from "@/shared/lib/format";
import { FormNumberInput } from "@/shared/ui/form-controls";
import { TextButton } from "@/shared/ui/text-button";
import { TomanIcon } from "@/shared/ui/toman-icon";
import { parseNumber } from "@nexload-sdk/persian/digits";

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
    const val = parseNumber(inputMin);

    if (val === null || val <= sliderMinimum) {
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
    const val = parseNumber(inputMax);

    if (val === null || val >= sliderMaximum) {
      onChange({ max: null, min: minimumPrice ?? null });
    } else {
      onChange({ max: val, min: minimumPrice ?? null });
    }
  };

  return (
    <div className="grid gap-3" data-base-ui-swipe-ignore>
      {!hideHeader ? (
        <div className="flex items-center justify-between gap-3">
          <Label className="type-label text-foreground inline-flex items-center gap-1.5">
            <span>بازه قیمت</span>
            <span className="sr-only">(به تومان)</span>
            <TomanIcon className="text-muted size-3.5" />
          </Label>
          {isCustomPrice ? (
            <TextButton
              className="type-caption text-muted hover:text-accent cursor-pointer transition-colors"
              onPress={() => onChange({ max: null, min: null })}
              type="button"
            >
              ریست قیمت
            </TextButton>
          ) : null}
        </div>
      ) : null}

      <div className="grid grid-cols-2 gap-2.5">
        <div className="flex flex-col gap-1.5">
          <span className="type-label text-muted inline-flex items-center gap-1 font-semibold">
            <span>از</span>
            <span className="sr-only">(به تومان)</span>
            <TomanIcon className="text-muted size-3" />
          </span>
          <FormNumberInput
            aria-label="حداقل قیمت به تومان"
            className="h-control-sm type-label w-full px-3 font-semibold tabular-nums"
            disabled={disabled}
            onBlur={handleMinBlur}
            onChange={(e) => setInputMin(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") handleMinBlur();
            }}
            placeholder={formatNumber(sliderMinimum)}
            value={inputMin}
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <span className="type-label text-muted inline-flex items-center gap-1 font-semibold">
            <span>تا</span>
            <span className="sr-only">(به تومان)</span>
            <TomanIcon className="text-muted size-3" />
          </span>
          <FormNumberInput
            aria-label="حداکثر قیمت به تومان"
            className="h-control-sm type-label w-full px-3 font-semibold tabular-nums"
            disabled={disabled}
            onBlur={handleMaxBlur}
            onChange={(e) => setInputMax(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") handleMaxBlur();
            }}
            placeholder={formatNumber(sliderMaximum)}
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
                      className="bg-accent pointer-events-none absolute h-full rounded-full"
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

      <div className="type-caption text-muted flex items-center justify-between px-0.5 tabular-nums">
        <span className="inline-flex items-center gap-1">
          <span>{formatNumber(sliderMinimum)}</span>
          <span className="sr-only">تومان</span>
          <TomanIcon className="text-muted size-3" />
        </span>
        <span className="inline-flex items-center gap-1">
          <span>{formatNumber(sliderMaximum)}</span>
          <span className="sr-only">تومان</span>
          <TomanIcon className="text-muted size-3" />
        </span>
      </div>

      {maximumAvailablePrice === undefined ? (
        <p className="text-muted type-body">بازه قیمت در دسترس نیست.</p>
      ) : null}
    </div>
  );
}
