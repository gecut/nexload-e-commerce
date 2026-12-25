"use client";

import type { DefaultCellComponentProps } from "payload";

import { formatStaffNumber, NO_VALUE } from "@/shared/lib/staff-format.util";

import { TextCell } from "./_text-cell.comp";

/** A count with Persian digits. An amount and a percent have components of their own. */
export function NumberCell(props: DefaultCellComponentProps) {
  const value: unknown = props.cellData;

  return <TextCell {...props} text={typeof value === "number" ? formatStaffNumber(value) : NO_VALUE} />;
}
