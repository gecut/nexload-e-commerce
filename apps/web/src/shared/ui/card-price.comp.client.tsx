"use client";

import { formatNumber } from "@/shared/lib";
import { type PricedCard, useCardPrices } from "@/shared/lib/client";

import { cardPrice } from "./_card-price.util";
import { TomanIcon } from "./toman-icon.comp";

export type CardPriceProps = PricedCard & {
  /** The place of the price in its row, for a parent that is no card. */
  className?: string;
  inStock: boolean;
  quantity: number;
};

type StruckPriceProps = { amount: number; isShown: boolean };

function StruckPrice({ amount, isShown }: StruckPriceProps) {
  return (
    <del aria-hidden={!isShown} className={`type-caption text-muted tabular-nums ${isShown ? "" : "invisible"}`}>
      <span className="sr-only">قیمت پیش از تخفیف </span>
      {formatNumber(amount)}
    </del>
  );
}

/**
 * The one price of a card, and the normal price struck through while a sale gives it. On a narrow card the struck price
 * goes under the price. A sale that starts or ends while the page is open changes the numbers in place: the row keeps the
 * room of the struck price from the first render, so no card grows.
 */
export function CardPrice({ className = "", inStock, priceChange, prices, quantity }: CardPriceProps) {
  const price = cardPrice(useCardPrices({ priceChange, prices }), quantity);

  if (price === null) return null;
  const struck = inStock ? price.baseAmount : null;
  const reserved = inStock ? (prices.basePrice ?? priceChange?.basePrice ?? null) : null;
  const shownStruck = struck ?? reserved;

  return (
    <p className={`flex flex-wrap items-center gap-x-2 ${inStock ? "" : "text-muted"} ${className}`}>
      <span className="inline-flex items-center gap-1">
        {price.prefix ? <span className="text-muted type-caption">{price.prefix}</span> : null}
        <span className="type-body font-semibold tabular-nums">{formatNumber(price.amount)}</span>
        <span className="sr-only">تومان</span>
        <TomanIcon className="text-muted size-4" />
      </span>
      {shownStruck === null ? null : <StruckPrice amount={shownStruck} isShown={struck !== null} />}
    </p>
  );
}
