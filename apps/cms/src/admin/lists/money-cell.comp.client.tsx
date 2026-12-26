"use client";

import type { ComponentProps } from "react";

import { NO_VALUE } from "@/shared/lib/staff-format.util";
import { MoneyCell } from "@nexload-sdk/payload-fields/admin/money-cell";

import { TextCell } from "./_text-cell.comp";

/** The money cell of the SDK with a mark on a missing amount, so that the theme can leave it out on a card. */
export function MarkedMoneyCell({ currency, display, displayCurrency, ...props }: ComponentProps<typeof MoneyCell>) {
  return typeof props.cellData === "number"
    ? <MoneyCell {...props} currency={currency} display={display} displayCurrency={displayCurrency} />
    : <TextCell {...props} text={NO_VALUE} />;
}
