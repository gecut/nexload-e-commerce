"use client";

import type { DefaultCellComponentProps } from "payload";

import { amountText } from "./_amount-cell.util";
import { TextCell } from "./_text-cell.comp";

/** An amount in Toman with its unit. The entities of the shop have the cell of payload-fields; the payment ones do not. */
export function AmountCell(props: DefaultCellComponentProps) {
  return <TextCell {...props} text={amountText(props)} />;
}
