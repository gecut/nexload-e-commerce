"use client";

import { ToggleButton, ToggleButtonGroup } from "@heroui/react";
import { SelectionIndicator } from "react-aria-components";

import { formatNumber } from "@/shared/lib";

import { useCatalogCommands, useCatalogData, useCatalogStatus } from "./listing.feature.client";

/**
 * «قیمت‌ها را برای خرید چند عدد ببینم؟»: a segmented control from a single unit to the deepest
 * quantity threshold; every card re-prices to the chosen stop.
 *
 * HeroUI ToggleButtonGroup in single mode gives the radio semantics and arrow-key movement. React
 * Aria's SelectionIndicator is the one white block that slides between stops, measured by the
 * browser, so it follows RTL and any segment width without arithmetic. Styles: `.quantity-ruler`
 * in globals.css.
 */
export function CatalogQuantityRuler() {
  const { quantityOptions } = useCatalogData();
  const { filters } = useCatalogStatus();
  const { commit } = useCatalogCommands();

  if (quantityOptions.length === 0) return null;
  const stops = [{ quantity: 1, savingPercent: 0 }, ...quantityOptions];
  const current = stops.findLast((stop) => stop.quantity <= filters.qty)?.quantity ?? 1;

  return (
    <div className="w-full lg:w-104">
      <p className="type-caption mb-2 font-semibold" id="quantity-ruler-label">
        قیمت‌ها را برای خرید چند عدد ببینم؟
      </p>
      <ToggleButtonGroup
        aria-labelledby="quantity-ruler-label"
        className="quantity-ruler"
        disallowEmptySelection
        fullWidth
        // While an update is pending, commit ignores the press and the controlled keys keep the old stop.
        onSelectionChange={(keys) => {
          const [key] = keys;

          if (key !== undefined) commit({ type: "quantity", quantity: Number(key) });
        }}
        selectedKeys={[String(current)]}
        selectionMode="single"
      >
        {stops.map((stop) => (
          <ToggleButton
            key={stop.quantity}
            aria-label={
              stop.quantity === 1
                ? "قیمت تکی"
                : `قیمت هر عدد در خرید ${formatNumber(stop.quantity)} عدد به بالا، تا ${formatNumber(stop.savingPercent)} درصد کمتر`
            }
            id={String(stop.quantity)}
          >
            <SelectionIndicator className="quantity-ruler__indicator" />
            <span className="type-body font-semibold tabular-nums">
              {stop.quantity === 1 ? "تکی" : `${formatNumber(stop.quantity)}+`}
            </span>
            <span className="type-label tabular-nums">
              {stop.quantity === 1 ? "قیمت پایه" : `تا ${formatNumber(stop.savingPercent)}٪ کمتر`}
            </span>
          </ToggleButton>
        ))}
      </ToggleButtonGroup>
    </div>
  );
}
