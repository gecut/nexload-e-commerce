import type { DefaultCellComponentProps } from "payload";

import { getObjectDotNotation } from "payload/shared";
import { match, P } from "ts-pattern";

import { formatStaffNumber, formatToman, NO_VALUE } from "@/shared/lib/staff-format.util";

/**
 * The unit that is stored beside the amount. An amount that stands in the row itself is Toman: the shop stores nothing
 * else.
 */
function unitOf(accessor: string, row: Record<string, unknown>): unknown {
  const group = accessor.split(".").slice(0, -1);

  if (group.length > 0) return getObjectDotNotation<unknown>(row, [...group, "unit"].join("."));

  return typeof row[accessor] === "number" ? "IRT" : undefined;
}

/** What the column of an amount says. */
export function amountText({
  cellData,
  field,
  rowData,
}: Pick<DefaultCellComponentProps, "cellData" | "field" | "rowData">): string {
  const value: unknown = cellData;

  if (typeof value !== "number") return NO_VALUE;
  // Money is whole, so an amount with a fraction has no words. The list must open all the same.
  if (!Number.isSafeInteger(value)) return formatStaffNumber(value);

  const name = "name" in field ? field.name : "";
  const accessor = "accessor" in field && typeof field.accessor === "string" ? field.accessor : name;

  return match(unitOf(accessor, rowData))
    .with(P.union("IRR", "IRT"), (unit) => formatToman(value, unit))
    // Open input: the row is what the database holds. Without a unit a guess could be ten times too much.
    .otherwise(() => formatStaffNumber(value));
}
