import type { CustomOrderConfigurationSnapshot } from "@repo/schema/custom-orders/configuration-snapshot";

import { SummaryList } from "@/shared/ui/summary-list.comp";

import { ColorSizeTable } from "./_color-size-table.comp";
import { colorSizeSheet, formatMetres } from "./fabric-need.util";

export type FabricNeedSectionProps = {
  snapshot: CustomOrderConfigurationSnapshot;
  totalQuantity: number;
};

/** Displays the colour × size quantity matrix with each colour's fabric need. */
export const FabricNeedSection = ({ snapshot, totalQuantity }: FabricNeedSectionProps) => (
  <section className="design-part">
    <h3 className="panel-card__subtitle">تعداد هر رنگ و سایز، و پارچه لازم</h3>
    <SummaryList
      rows={[
        { label: "مدل", value: snapshot.model.title },
        { label: "پارچه", value: `${snapshot.fabric.title} (هر طاقه ${formatMetres(snapshot.fabric.boltLengthCm)})` },
      ]}
    />
    <div className="design-part__table">
      <ColorSizeTable
        borderColor="var(--theme-border-color)"
        sheet={colorSizeSheet(snapshot)}
        totalQuantity={totalQuantity}
      />
    </div>
  </section>
);
