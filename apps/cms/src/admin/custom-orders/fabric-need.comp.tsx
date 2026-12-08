import type { CustomOrderConfigurationSnapshot } from "@repo/schema/custom-orders/configuration-snapshot";

import { ColorSizeTable } from "./_color-size-table.comp";
import { colorSizeSheet, formatMetres } from "./fabric-need.util";

export type FabricNeedSectionProps = {
  snapshot: CustomOrderConfigurationSnapshot;
  totalQuantity: number;
};

/** Displays the colour × size quantity matrix with each colour's fabric need. */
export const FabricNeedSection = ({ snapshot, totalQuantity }: FabricNeedSectionProps) => (
  <div className="custom-order-actions__fabric">
    <h4>نیاز پارچه و جدول رنگ × سایز</h4>
    <p>
      <strong>مدل:</strong> {snapshot.model.title}
      {" — "}
      <strong>پارچه:</strong> {snapshot.fabric.title}
      {" (هر طاقه "}
      {formatMetres(snapshot.fabric.boltLengthCm)}
      {")"}
    </p>
    <ColorSizeTable
      borderColor="var(--theme-border-color)"
      sheet={colorSizeSheet(snapshot)}
      totalQuantity={totalQuantity}
    />
  </div>
);
