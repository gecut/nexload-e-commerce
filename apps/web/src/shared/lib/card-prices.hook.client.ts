"use client";

import type { InferContractRouterOutputs } from "@orpc/contract";
import type { ApiContract } from "@repo/contracts/api";

import { usePassedMoment } from "./passed-moment.hook.client";

type ListedProduct = InferContractRouterOutputs<ApiContract>["catalog"]["listing"]["items"][number];

export type CardPrices = ListedProduct["prices"];

export type PricedCard = Pick<ListedProduct, "priceChange" | "prices">;

/** The prices a product card shows now: the ones of its answer, and from the start or end of a sale on the announced ones. */
export function useCardPrices({ priceChange, prices }: PricedCard): CardPrices {
  const passed = usePassedMoment(priceChange === null ? [] : [priceChange.at]);

  return priceChange !== null && passed > 0 ? priceChange : prices;
}
