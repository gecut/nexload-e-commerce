"use client";

import type { DefaultCellComponentProps } from "payload";

import { statusCellView } from "./_status-cell.util";
import { TextCell } from "./_text-cell.comp";

/** A status or a switch as a coloured word. */
export function StatusCell(props: DefaultCellComponentProps) {
  const { text, tone } = statusCellView(props);

  return <TextCell {...props} className={`status-label status-label--${tone}`} text={text} />;
}
