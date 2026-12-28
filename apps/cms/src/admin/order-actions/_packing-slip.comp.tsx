import { formatStaffNumber } from "@/shared/lib/staff-format.util";
import { PrintSection, PrintTickBox } from "@/shared/ui/print-sheet.comp";

import { LineCode, type LineColumn, LineName, LinesTable, OrderSheet, type OrderToPrint, PrintLine, ReceiverSection } from "./_print-parts.comp";

const columns: LineColumn[] = [
  { cell: () => <PrintTickBox />, label: "✓", width: "8%" },
  {
    cell: ({ quantity }) => <strong style={{ fontSize: "20pt", lineHeight: 1.2 }}>{formatStaffNumber(quantity)}</strong>,
    label: "تعداد",
    width: "16%",
  },
  { cell: (line) => <LineName line={line} />, label: "کالا", width: "48%" },
  { cell: (line) => <LineCode line={line} />, label: "کد انبار", width: "28%" },
];

export type PackingSlipProps = { order: OrderToPrint };

/** The paper for the packer and for the parcel. It may lie in a gift, so it holds no price. */
export const PackingSlip = ({ order }: PackingSlipProps) => {
  const { lines } = order.receipt;

  return (
    <OrderSheet name="برگه بسته‌بندی" order={order}>
      <ReceiverSection receipt={order.receipt} />
      <PrintSection title="کالاها">
        <LinesTable columns={columns} lines={lines} />
      </PrintSection>
      <PrintLine label="تعداد کل">{formatStaffNumber(lines.reduce((total, { quantity }) => total + quantity, 0))}</PrintLine>
    </OrderSheet>
  );
};
