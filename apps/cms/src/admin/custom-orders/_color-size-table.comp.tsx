import type { CSSProperties } from "react";

import { formatNumber } from "@nexload-sdk/persian/digits";

import type { ColorSizeSheet } from "./fabric-need.util";

export type ColorSizeTableProps = {
  /** The cell border colour: the admin theme border on screen, black on the print card. */
  borderColor: string;
  sheet: ColorSizeSheet;
  totalQuantity: number;
};

/** The colour × size quantities with each colour's total, metres needed and bolts + extra metres. */
export const ColorSizeTable = ({ borderColor, sheet, totalQuantity }: ColorSizeTableProps) => {
  const cell: CSSProperties = { border: `1px solid ${borderColor}`, padding: "4px 6px", textAlign: "center" };
  const startCell: CSSProperties = { ...cell, textAlign: "start" };

  return (
    <table style={{ borderCollapse: "collapse", marginTop: "8px", width: "100%" }}>
      <thead>
        <tr>
          <th style={startCell}>رنگ</th>
          {sheet.columns.map((column) => <th key={column.idKey} style={cell}>{column.title}</th>)}
          <th style={cell}>تعداد</th>
          <th style={cell}>متر لازم</th>
          <th style={cell}>طاقهٔ کامل + متر اضافه</th>
        </tr>
      </thead>
      <tbody>
        {sheet.lines.map((line) => (
          <tr key={line.code} style={{ breakInside: "avoid" }}>
            <td style={startCell}>
              <span
                aria-hidden="true"
                style={{
                  backgroundColor: line.hex,
                  border: `1px solid ${borderColor}`,
                  borderRadius: "9999px",
                  display: "inline-block",
                  height: "12px",
                  marginInlineEnd: "6px",
                  verticalAlign: "middle",
                  width: "12px",
                }}
              />
              {line.title}
            </td>
            {sheet.columns.map((column) => {
              const quantity = line.quantitiesBySize.get(column.idKey) ?? 0;

              return <td key={column.idKey} style={cell}>{quantity > 0 ? formatNumber(quantity) : "—"}</td>;
            })}
            <td style={{ ...cell, fontWeight: 700 }}>{formatNumber(line.quantity)}</td>
            <td style={cell}>{line.metres}</td>
            <td style={cell}>{line.bolts}</td>
          </tr>
        ))}
      </tbody>
      <tfoot>
        <tr>
          <th colSpan={sheet.columns.length + 1} style={startCell}>تعداد کل سفارش</th>
          <th style={cell}>{formatNumber(totalQuantity)}</th>
          <th colSpan={2} style={cell} />
        </tr>
      </tfoot>
    </table>
  );
};
