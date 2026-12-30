"use client";

import { Label, Slider } from "@heroui/react";

import { formatNumber } from "@/shared/lib";
import { FormNumberInput, TextButton, TomanIcon } from "@/shared/ui";

import type { PriceRange } from "./_price.util";

import { useCatalogPriceRange } from "./price-range.feature.client";

type CatalogPriceFieldProps = {
  minimumAvailablePrice?: number;
  maximumAvailablePrice?: number;
  minimumPrice?: number | null;
  maximumPrice?: number | null;
  onChange?: (range: PriceRange) => void;
  hideHeader?: boolean;
};

export function CatalogPriceField({
  minimumAvailablePrice,
  maximumAvailablePrice,
  maximumPrice,
  minimumPrice,
  onChange = () => undefined,
  hideHeader = false,
}: CatalogPriceFieldProps) {
  const { isAvailable, isChosen, maximum, minimum, reset, slider } = useCatalogPriceRange({
    maximumAvailablePrice,
    maximumPrice,
    minimumAvailablePrice,
    minimumPrice,
    onChange,
  });

  return (
    <div className="grid gap-3" data-base-ui-swipe-ignore>
      {!hideHeader ? (
        <div className="flex items-center justify-between gap-3">
          <Label className="type-label text-foreground inline-flex items-center gap-1.5">
            <span>بازه قیمت</span>
            <span className="sr-only">(به تومان)</span>
            <TomanIcon className="text-muted size-3.5" />
          </Label>
          {isChosen ? (
            <TextButton
              className="type-caption text-muted hover:text-accent cursor-pointer transition-colors"
              onPress={reset}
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
            onBlur={minimum.apply}
            onChange={(e) => minimum.setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") minimum.apply();
            }}
            placeholder={formatNumber(minimum.limit)}
            value={minimum.text}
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
            onBlur={maximum.apply}
            onChange={(e) => maximum.setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") maximum.apply();
            }}
            placeholder={formatNumber(maximum.limit)}
            value={maximum.text}
          />
        </div>
      </div>

      <div className="px-2.5">
        <Slider
          aria-label="بازه قیمت به تومان"
          className="catalog-price-slider w-full py-2"
          dir="rtl"
          isDisabled={!isAvailable}
          maxValue={maximum.limit}
          minValue={minimum.limit}
          onChange={(value) => {
            if (!Array.isArray(value)) return;
            const [min, max] = value;

            if (min === undefined || max === undefined) return;
            slider.change(min, max);
          }}
          step={slider.step}
          value={slider.values}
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
      </div>

      <div className="type-caption text-muted flex items-center justify-between px-0.5 tabular-nums">
        <span className="inline-flex items-center gap-1">
          <span>{formatNumber(minimum.limit)}</span>
          <span className="sr-only">تومان</span>
          <TomanIcon className="text-muted size-3" />
        </span>
        <span className="inline-flex items-center gap-1">
          <span>{formatNumber(maximum.limit)}</span>
          <span className="sr-only">تومان</span>
          <TomanIcon className="text-muted size-3" />
        </span>
      </div>

      {!isAvailable ? (
        <p className="text-muted type-body">بازه قیمت در دسترس نیست.</p>
      ) : null}
    </div>
  );
}
