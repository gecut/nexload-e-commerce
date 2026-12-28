import type { ReactNode } from "react";

import { match } from "ts-pattern";

import { formatStaffDateTime, formatStaffMobile } from "@/shared/lib/staff-format.util";
import { nextStepTexts } from "@/shared/ui/next-step.constants";
import { PrintSection, PrintSheet } from "@/shared/ui/print-sheet.comp";
import { toPersianDigits } from "@nexload-sdk/persian/digits";

import type { readOrderToPrint } from "./_operations.adapter";

/** The receipt of an order and the status that it has now. */
export type OrderToPrint = Awaited<ReturnType<typeof readOrderToPrint>>;

type Receipt = OrderToPrint["receipt"];

const cellStyle = { border: "1px solid #000000", padding: "4px 6px", textAlign: "center" } as const;

type PrintLineProps = { children: ReactNode; label: string };

/** One fact on the paper, after its name. */
export const PrintLine = ({ children, label }: PrintLineProps) => (
  <p style={{ margin: 0 }}><strong>{label}:</strong> {children}</p>
);

type PrintPhoneProps = { value: string };

/** A phone number to read and dial, not to copy: its digits are Persian. */
export const PrintPhone = ({ value }: PrintPhoneProps) => <bdi dir="ltr">{toPersianDigits(formatStaffMobile(value))}</bdi>;

/** What the reader must know before anything else: the order is closed, or nobody has paid for it. */
function warningsOf({ receipt, status }: OrderToPrint): string[] {
  const closed = match(status)
    .with("cancelled", () => [nextStepTexts.cancelled])
    .with("expired", () => [nextStepTexts.expired])
    .with("pending-payment", "paid", "processing", "shipped", "delivered", () => [])
    .exhaustive();

  return [...closed, ...(receipt.paidAt === null ? ["این سفارش پرداخت نشده است."] : [])];
}

type OrderSheetProps = { children: ReactNode; head?: ReactNode; name: string; order: OrderToPrint };

/** The frame that both papers of an order share: its number, its date and the warnings. */
export const OrderSheet = ({ children, head, name, order }: OrderSheetProps) => {
  const { createdAt, number } = order.receipt;
  const warnings = warningsOf(order);

  return (
    <PrintSheet
      head={(
        <>
          <PrintLine label="ثبت سفارش">{formatStaffDateTime(createdAt)}</PrintLine>
          {head}
        </>
      )}
      title={<>{name} — سفارش <bdi dir="ltr">{number}</bdi></>}
    >
      {warnings.length > 0 && (
        <div style={{ border: "2px solid #000000", fontWeight: 700, marginBottom: "12px", padding: "6px 8px" }}>
          {warnings.map((warning) => <p key={warning} style={{ margin: 0 }}>{warning}</p>)}
        </div>
      )}
      {children}
    </PrintSheet>
  );
};

type ReceiverSectionProps = { receipt: Receipt };

/** Who gets the parcel, where, and how it goes there. */
export const ReceiverSection = ({ receipt: { address, shippingMethod } }: ReceiverSectionProps) => (
  <PrintSection isUnbroken title="گیرنده">
    <PrintLine label="نام"><strong style={{ fontSize: "14pt" }}>{address.receiverName}</strong></PrintLine>
    <PrintLine label="شماره موبایل"><PrintPhone value={address.phone} /></PrintLine>
    <PrintLine label="نشانی">
      {toPersianDigits([address.province, address.city, address.fullAddress].join("، "))}
    </PrintLine>
    <PrintLine label="کد پستی"><bdi dir="ltr">{toPersianDigits(address.postalCode)}</bdi></PrintLine>
    <PrintLine label="روش ارسال">{shippingMethod.title}</PrintLine>
  </PrintSection>
);

type Line = Receipt["lines"][number];

export type LineColumn = { cell: (line: Line) => ReactNode; label: string; width: string };

type LinesTableProps = { columns: LineColumn[]; lines: Line[] };

/**
 * The lines of the order. The widths are fixed, so a long name wraps and pushes no column off the paper, and the
 * browser repeats the head on each page.
 */
export const LinesTable = ({ columns, lines }: LinesTableProps) => (
  <table style={{ borderCollapse: "collapse", tableLayout: "fixed", width: "100%" }}>
    <thead>
      <tr>
        {columns.map(({ label, width }) => <th key={label} style={{ ...cellStyle, width }}>{label}</th>)}
      </tr>
    </thead>
    <tbody>
      {lines.map((line) => (
        <tr key={line.id}>
          {columns.map(({ cell, label }) => <td key={label} style={cellStyle}>{cell(line)}</td>)}
        </tr>
      ))}
    </tbody>
  </table>
);

type LineNameProps = { line: Line };

/** The names of the product and of its variant, each in its own direction. */
export const LineName = ({ line }: LineNameProps) => (
  <div style={{ textAlign: "start" }}>
    <div><strong><bdi>{line.title}</bdi></strong></div>
    <div><bdi>{line.variantTitle}</bdi></div>
  </div>
);

/** The stock code of a line. */
export const LineCode = ({ line }: LineNameProps) => <bdi dir="ltr">{line.sku}</bdi>;
