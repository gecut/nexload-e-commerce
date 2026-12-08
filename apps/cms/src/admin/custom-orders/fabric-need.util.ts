import { fabricNeed } from "@repo/schema/custom-orders/pricing";

import { formatNumber } from "@nexload-sdk/persian/digits";

export type FabricNeedInput = {
  boltLengthCm: number;
  consumptionCm: number;
  quantity: number;
};

export type OrderFabricNeedInput = {
  boltLengthCm: number;
  colors: readonly { quantity: number; title: string }[];
  consumptionCm: number;
};

function formatExtraLength(extraCm: number): string {
  if (extraCm % 100 === 0) {
    return `${formatNumber(extraCm / 100)} متر`;
  }

  return `${formatNumber(extraCm)} سانتی‌متر`;
}

/** Formats one colour's fabric requirement in Persian (e.g. «۲ طاقه کامل» or «۱ طاقه + ۱۲ متر»). */
export function formatFabricNeed(input: FabricNeedInput): string {
  const { extraCm, fullBolts } = fabricNeed(input);

  if (fullBolts > 0 && extraCm === 0) {
    return `${formatNumber(fullBolts)} طاقه کامل`;
  }
  if (fullBolts > 0) {
    return `${formatNumber(fullBolts)} طاقه + ${formatExtraLength(extraCm)}`;
  }

  return formatExtraLength(extraCm);
}

/** Formats the fabric need for every colour of a custom order, separated by «؛ ». */
export function formatOrderFabricNeeds(input: OrderFabricNeedInput): string {
  return input.colors
    .map((color) => `${color.title}: ${formatFabricNeed({
      boltLengthCm: input.boltLengthCm,
      consumptionCm: input.consumptionCm,
      quantity: color.quantity,
    })}`)
    .join("؛ ");
}
