"use client";

import { useState } from "react";

import { parseNumber } from "@nexload-sdk/persian/digits";

import {
  type PriceRange,
  priceSliderMaximumToman,
  priceSliderMinimumToman,
  priceSliderStepToman,
  priceSliderValues,
} from "./_price.util";

function priceText(price: number | null | undefined) {
  return price === null || price === undefined ? "" : String(price);
}

export type CatalogPriceRangeInput = {
  /** The highest price of the shop; without one there is no range to choose from. */
  maximumAvailablePrice?: number;
  maximumPrice?: number | null;
  minimumAvailablePrice?: number;
  minimumPrice?: number | null;
  onChange: (range: PriceRange) => void;
};

/** The price filter, as two typed prices and as a slider. A price at an end of the range is no limit. */
export function useCatalogPriceRange({
  maximumAvailablePrice,
  maximumPrice,
  minimumAvailablePrice,
  minimumPrice,
  onChange,
}: CatalogPriceRangeInput) {
  const sliderMaximum = priceSliderMaximumToman(
    maximumAvailablePrice ?? 0,
    Math.max(maximumPrice ?? 0, minimumPrice ?? 0),
  );
  const sliderMinimum = Math.min(
    sliderMaximum,
    priceSliderMinimumToman(minimumAvailablePrice ?? 0, sliderMaximum),
  );

  // Typed text lives only while the user edits; otherwise the inputs show the props.
  const [editingMin, setEditingMin] = useState<string | null>(null);
  const [editingMax, setEditingMax] = useState<string | null>(null);
  const inputMin = editingMin ?? priceText(minimumPrice);
  const inputMax = editingMax ?? priceText(maximumPrice);

  // Leaving a field that nobody changed says nothing: the filter may have been taken off elsewhere meanwhile.
  function applyMinimum() {
    if (editingMin === null) return;
    setEditingMin(null);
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
  }

  function applyMaximum() {
    if (editingMax === null) return;
    setEditingMax(null);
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
  }

  return {
    isAvailable: maximumAvailablePrice !== undefined,
    isChosen: minimumPrice !== null || maximumPrice !== null,
    /** `limit`: the end of the range. `apply`: the visitor is done with the field. */
    maximum: { apply: applyMaximum, limit: sliderMaximum, setText: setEditingMax, text: inputMax },
    minimum: { apply: applyMinimum, limit: sliderMinimum, setText: setEditingMin, text: inputMin },
    reset: () => onChange({ max: null, min: null }),
    slider: {
      change: (min: number, max: number) =>
        onChange({
          max: max === sliderMaximum ? null : max,
          min: min === sliderMinimum ? null : min,
        }),
      step: priceSliderStepToman(sliderMaximum),
      values: priceSliderValues({
        maximumAvailablePrice: sliderMaximum,
        maximumPrice: maximumPrice ?? undefined,
        minimumAvailablePrice: minimumAvailablePrice ?? 0,
        minimumPrice: minimumPrice ?? undefined,
      }),
    },
  };
}
