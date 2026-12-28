import type { ReactNode } from "react";

import { formatNumber } from "@/shared/lib";
import { CodeText } from "@/shared/ui";

import type { OrderReceipt } from "./_api.types";

function HeadCell({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <th
      className={`type-caption text-muted px-2 pb-3 text-start first:ps-0 last:pe-0 last:text-end ${className}`}
      scope="col"
    >
      {children}
    </th>
  );
}

/** A figure of a line: a labelled row on a phone, a cell of the table on a wide screen and on paper. */
function Figure({
  children,
  isTotal = false,
  label,
}: {
  children: ReactNode;
  isTotal?: boolean;
  label: string;
}) {
  return (
    <td
      className={`flex justify-between gap-4 whitespace-nowrap tabular-nums sm:table-cell sm:px-2 sm:py-3 print:table-cell print:px-2 print:py-2 ${
        isTotal
          ? "font-semibold sm:pe-0 sm:text-end print:pe-0 print:text-end"
          : ""
      }`}
    >
      <span className="text-muted font-normal sm:hidden print:hidden">
        {label}
      </span>
      {children}
    </td>
  );
}

/** The lines of a receipt. The paper always gets the table, whatever screen it is printed from. */
export function ReceiptLines({ lines }: { lines: OrderReceipt["lines"] }) {
  return (
    <table className="type-body block w-full sm:table print:table">
      {/* A caption beside a block table shrinks to its longest word, so on a phone it is a block too. */}
      <caption className="type-caption text-muted block pb-4 text-start sm:table-caption print:table-caption">
        قیمت‌ها به تومان است.
      </caption>
      <thead className="sr-only sm:not-sr-only print:not-sr-only">
        <tr>
          <HeadCell>کالا</HeadCell>
          <HeadCell>تعداد</HeadCell>
          <HeadCell>قیمت هر عدد</HeadCell>
          <HeadCell>جمع</HeadCell>
        </tr>
      </thead>
      <tbody className="block sm:table-row-group print:table-row-group">
        {lines.map((line) => (
          <tr
            className="grid break-inside-avoid gap-1 py-4 align-top sm:table-row print:table-row"
            key={String(line.id)}
          >
            <td className="break-words sm:py-3 sm:pe-2 print:py-2 print:pe-2">
              <span className="block font-semibold">{line.title}</span>
              <span className="type-caption text-muted block">
                {line.variantTitle ? `${line.variantTitle}، ` : ""}
                <CodeText>{line.sku}</CodeText>
              </span>
            </td>
            <Figure label="تعداد">{formatNumber(line.quantity)}</Figure>
            <Figure label="قیمت هر عدد">{formatNumber(line.unitPrice)}</Figure>
            <Figure isTotal label="جمع">
              {formatNumber(line.lineTotal)}
            </Figure>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
