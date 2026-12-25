"use client";

import type { DefaultCellComponentProps } from "payload";

import { NO_VALUE } from "@/shared/lib/staff-format.util";

import { statusCellView } from "./_status-cell.util";
import { TextCell } from "./_text-cell.comp";

/** A status or a switch as a coloured word. */
export function StatusCell(props: DefaultCellComponentProps) {
  const { text, tone } = statusCellView(props);
  // A dash stands for no value, as in every other column, so it has no shape of a label.
  const className = text === NO_VALUE ? "status-label--nothing" : `status-label status-label--${tone}`;

  return <TextCell {...props} className={className} text={text} />;
}
