"use client";

import type { DefaultCellComponentProps } from "payload";

import { NO_VALUE, statusCellView } from "./_status-cell.util";
import { TextCell } from "./_text-cell.comp";

/** A status or a switch as a coloured word. */
export function StatusCell(props: DefaultCellComponentProps) {
  const { text, tone } = statusCellView(props);
  const className = `status-label status-label--${tone}${text === NO_VALUE ? " status-label--nothing" : ""}`;

  return <TextCell {...props} className={className} text={text} />;
}
