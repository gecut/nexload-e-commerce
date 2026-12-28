import type { ReactNode } from "react";

import { match } from "ts-pattern";

import { formatStaffDate, formatStaffDateTime, formatStaffNumber, formatToman } from "@/shared/lib/staff-format.util";
import { PrintSection } from "@/shared/ui/print-sheet.comp";

import {
  LineCode,
  type LineColumn,
  LineName,
  LinesTable,
  OrderSheet,
  type OrderToPrint,
  PrintLine,
  PrintPhone,
  ReceiverSection,
} from "./_print-parts.comp";

type Receipt = OrderToPrint["receipt"];

/** What the customer paid for the shipping, or whom they pay it to. */
function shippingText({ shippingAmount, shippingMethod }: Receipt): string {
  return match(shippingMethod.paymentMode)
    .with("pay-on-delivery", () => "پرداخت هنگام تحویل")
    // An order from before payment modes existed has null: it was prepaid.
    .with("prepaid", null, () => shippingAmount === 0 ? "رایگان" : formatToman(shippingAmount))
    .exhaustive();
}

type AmountRowProps = { children: ReactNode; isTotal?: boolean; label: string };

const AmountRow = ({ children, isTotal = false, label }: AmountRowProps) => (
  <div style={{ display: "flex", gap: "16px", justifyContent: "space-between", ...(isTotal ? { fontSize: "14pt", fontWeight: 700 } : {}) }}>
    <dt>{label}</dt>
    <dd style={{ margin: 0, whiteSpace: "nowrap" }}>{children}</dd>
  </div>
);

type AmountsProps = { receipt: Receipt };

/** The amounts that the order recorded, in the order in which they were summed. A refund changes no line above it. */
const Amounts = ({ receipt }: AmountsProps) => (
  <dl className="print-sheet__unbroken" style={{ margin: "0 0 12px" }}>
    <AmountRow label="جمع کالاها">{formatToman(receipt.subtotal)}</AmountRow>
    {receipt.discountAmount > 0 && <AmountRow label="تخفیف">{`− ${formatToman(receipt.discountAmount)}`}</AmountRow>}
    <AmountRow label="هزینه ارسال">{shippingText(receipt)}</AmountRow>
    {receipt.taxAmount > 0 && (
      <AmountRow label={`مالیات بر ارزش افزوده${receipt.taxIncludedInPrices ? " (داخل قیمت‌ها حساب شده است)" : ""}`}>
        {formatToman(receipt.taxAmount)}
      </AmountRow>
    )}
    <AmountRow isTotal label="مبلغ نهایی">{formatToman(receipt.finalAmount)}</AmountRow>
    {receipt.refunds.map(({ amount, transferredAt }, index) => (
      // Two refunds may share their day and their amount, and the list of a printed paper never changes.
      <AmountRow key={index} label={`بازگشت وجه${transferredAt ? ` در ${formatStaffDate(transferredAt)}` : ""}`}>
        {formatToman(amount)}
      </AmountRow>
    ))}
  </dl>
);

const columns: LineColumn[] = [
  { cell: (line) => <LineName line={line} />, label: "کالا", width: "34%" },
  { cell: (line) => <LineCode line={line} />, label: "کد انبار", width: "20%" },
  { cell: ({ quantity }) => formatStaffNumber(quantity), label: "تعداد", width: "10%" },
  { cell: ({ unitPrice }) => formatStaffNumber(unitPrice), label: "قیمت هر عدد", width: "18%" },
  { cell: ({ lineTotal }) => formatStaffNumber(lineTotal), label: "جمع", width: "18%" },
];

export type InvoiceProps = { order: OrderToPrint };

/** The simple invoice of an order. It is no tax invoice, and says nothing that sounds like one. */
export const Invoice = ({ order }: InvoiceProps) => {
  const { receipt } = order;
  const { buyer, lines, paidAt, seller } = receipt;

  return (
    <OrderSheet
      head={paidAt && <PrintLine label="پرداخت">{formatStaffDateTime(paidAt)}</PrintLine>}
      name="فاکتور"
      order={order}
    >
      <PrintSection isUnbroken title="فروشنده">
        <PrintLine label="نام">{seller.name}</PrintLine>
        {seller.phone && <PrintLine label="تلفن"><PrintPhone value={seller.phone} /></PrintLine>}
      </PrintSection>
      <PrintSection isUnbroken title="خریدار">
        <PrintLine label="نام">{buyer.name}</PrintLine>
        <PrintLine label="شماره موبایل"><PrintPhone value={buyer.phone} /></PrintLine>
      </PrintSection>
      <ReceiverSection receipt={receipt} />
      <PrintSection title="کالاها (قیمت‌ها به تومان)">
        <LinesTable columns={columns} lines={lines} />
      </PrintSection>
      <Amounts receipt={receipt} />
    </OrderSheet>
  );
};
