import type { CustomOrderConfigurationSnapshot } from "@repo/schema/custom-orders/configuration-snapshot";

import { fabricNeed } from "@repo/schema/custom-orders/pricing";

import { formatNumber } from "@nexload-sdk/persian/digits";

export type FabricNeedInput = {
  boltLengthCm: number;
  consumptionCm: number;
  quantity: number;
};

/** One size column of the colour × size table, in the order the sizes first appear. */
export type SizeColumn = { idKey: string; title: string };

/** One colour line: its quantities per size, its total and the fabric it needs. */
export type ColorFabricLine = {
  /** Full bolts plus the extra length, e.g. «۱ طاقه + ۵ متر». */
  bolts: string;
  code: string;
  hex: string;
  /** The fabric length the colour needs, e.g. «۴۵ متر». */
  metres: string;
  quantitiesBySize: ReadonlyMap<string, number>;
  quantity: number;
  title: string;
};

/** The colour × size table and the per-colour fabric need, shared by the panel and the print card. */
export type ColorSizeSheet = { columns: SizeColumn[]; lines: ColorFabricLine[] };

type SheetSnapshot = Pick<CustomOrderConfigurationSnapshot, "colors" | "fabric" | "model">;

function formatLength(lengthCm: number): string {
  if (lengthCm % 100 === 0) {
    return `${formatNumber(lengthCm / 100)} متر`;
  }

  return `${formatNumber(lengthCm)} سانتی‌متر`;
}

/** Formats one colour's fabric requirement in Persian (e.g. «۲ طاقه کامل» or «۱ طاقه + ۱۲ متر»). */
export function formatFabricNeed(input: FabricNeedInput): string {
  const { extraCm, fullBolts } = fabricNeed(input);

  if (fullBolts > 0 && extraCm === 0) {
    return `${formatNumber(fullBolts)} طاقه کامل`;
  }
  if (fullBolts > 0) {
    return `${formatNumber(fullBolts)} طاقه + ${formatLength(extraCm)}`;
  }

  return formatLength(extraCm);
}

/** The size columns of the colour × size table: every size of every colour once, in first-seen order. */
export function collectSizeColumns(colors: CustomOrderConfigurationSnapshot["colors"]): SizeColumn[] {
  const columns = new Map<string, SizeColumn>();

  for (const size of colors.flatMap((color) => color.sizes)) {
    const idKey = String(size.sizeId);

    if (!columns.has(idKey)) columns.set(idKey, { idKey, title: size.title, });
  }

  return [...columns.values()];
}

/** The colour × size table of a custom order with each colour's quantity, metres needed and bolts + extra. */
export function colorSizeSheet(snapshot: SheetSnapshot): ColorSizeSheet {
  return {
    columns: collectSizeColumns(snapshot.colors),
    lines: snapshot.colors.map((color) => {
      const need = { boltLengthCm: snapshot.fabric.boltLengthCm, consumptionCm: snapshot.model.consumptionCm, quantity: color.quantity, };

      return {
        bolts: formatFabricNeed(need),
        code: color.code,
        hex: color.hex,
        metres: formatLength(fabricNeed(need).totalCm),
        quantitiesBySize: new Map(color.sizes.map((size) => [String(size.sizeId), size.quantity])),
        quantity: color.quantity,
        title: color.title,
      };
    }),
  };
}
