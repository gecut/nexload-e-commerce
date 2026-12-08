import type { CustomOrderConfigurationSnapshot } from "@repo/schema/custom-orders/configuration-snapshot";

import { formatNumber } from "@nexload-sdk/persian/digits";

import { formatOrderFabricNeeds } from "./fabric-need.util";

export type FabricNeedSectionProps = {
  snapshot: CustomOrderConfigurationSnapshot;
  totalQuantity: number;
};

type SizeColumn = { idKey: string; title: string };

function collectSizeColumns(colors: CustomOrderConfigurationSnapshot["colors"]): SizeColumn[] {
  const seen = new Set<string>();
  const columns: SizeColumn[] = [];

  for (const color of colors) {
    for (const size of color.sizes) {
      const idKey = String(size.sizeId);

      if (!seen.has(idKey)) {
        seen.add(idKey);
        columns.push({ idKey, title: size.title });
      }
    }
  }

  return columns;
}

/** Displays per-colour fabric requirements and the colour × size quantity matrix. */
export const FabricNeedSection = ({ snapshot, totalQuantity }: FabricNeedSectionProps) => {
  const sizeColumns = collectSizeColumns(snapshot.colors);
  const summary = formatOrderFabricNeeds({
    boltLengthCm: snapshot.fabric.boltLengthCm,
    colors: snapshot.colors,
    consumptionCm: snapshot.model.consumptionCm,
  });

  return (
    <div className="custom-order-actions__fabric">
      <h4>مصرف پارچه و جدول رنگ × سایز</h4>
      <p>
        <strong>مدل:</strong> {snapshot.model.title}
        {" — "}
        <strong>پارچه:</strong> {snapshot.fabric.title}
        {" (هر طاقه "}
        {formatNumber(snapshot.fabric.boltLengthCm / 100)}
        {" متر)"}
      </p>
      <p>{summary}</p>
      <table style={{ borderCollapse: "collapse", marginTop: "8px", width: "100%" }}>
        <thead>
          <tr>
            <th style={{ border: "1px solid var(--theme-border-color)", padding: "6px 8px", textAlign: "start" }}>
              رنگ
            </th>
            {sizeColumns.map((column) => (
              <th
                key={column.idKey}
                style={{ border: "1px solid var(--theme-border-color)", padding: "6px 8px", textAlign: "center" }}
              >
                {column.title}
              </th>
            ))}
            <th style={{ border: "1px solid var(--theme-border-color)", padding: "6px 8px", textAlign: "center" }}>
              جمع
            </th>
          </tr>
        </thead>
        <tbody>
          {snapshot.colors.map((color) => {
            const bySize = new Map(color.sizes.map((size) => [String(size.sizeId), size.quantity]));

            return (
              <tr key={color.code}>
                <td style={{ border: "1px solid var(--theme-border-color)", padding: "6px 8px" }}>
                  <span
                    aria-hidden="true"
                    style={{
                      backgroundColor: color.hex,
                      border: "1px solid var(--theme-border-color)",
                      borderRadius: "9999px",
                      display: "inline-block",
                      height: "12px",
                      marginInlineEnd: "6px",
                      verticalAlign: "middle",
                      width: "12px",
                    }}
                  />
                  {color.title}
                </td>
                {sizeColumns.map((column) => {
                  const qty = bySize.get(column.idKey) ?? 0;

                  return (
                    <td
                      key={column.idKey}
                      style={{ border: "1px solid var(--theme-border-color)", padding: "6px 8px", textAlign: "center" }}
                    >
                      {qty > 0 ? formatNumber(qty) : "—"}
                    </td>
                  );
                })}
                <td style={{ border: "1px solid var(--theme-border-color)", fontWeight: 600, padding: "6px 8px", textAlign: "center" }}>
                  {formatNumber(color.quantity)}
                </td>
              </tr>
            );
          })}
        </tbody>
        <tfoot>
          <tr>
            <th
              colSpan={sizeColumns.length + 1}
              style={{ border: "1px solid var(--theme-border-color)", padding: "6px 8px", textAlign: "start" }}
            >
              تعداد کل سفارش
            </th>
            <th style={{ border: "1px solid var(--theme-border-color)", padding: "6px 8px", textAlign: "center" }}>
              {formatNumber(totalQuantity)}
            </th>
          </tr>
        </tfoot>
      </table>
    </div>
  );
};
