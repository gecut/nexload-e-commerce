"use client";

import type { DefaultCellComponentProps } from "payload";

import { formatStaffMobile } from "@/shared/lib/staff-format.util";

import { TextCell } from "./_text-cell.comp";

/** The buyer as the order has stored them. */
type Buyer = { firstName?: null | string; lastName?: null | string; phone?: null | string };

/**
 * Name and mobile of the buyer. Payload offers a group as a column only when it has a cell. When a person moves the
 * column to the front, the first line is the link of the row.
 */
export function BuyerCell(props: DefaultCellComponentProps) {
  const { firstName, lastName, phone } = (props.cellData ?? {}) as Buyer;
  const name = [firstName, lastName].filter(Boolean).join(" ");
  const mobile = phone ? formatStaffMobile(phone) : "";

  const first = name || mobile || "—";

  return (
    <div className="buyer-cell">
      {props.link
        ? <TextCell {...props} className={name ? undefined : "ltr-field"} text={first} />
        : <span dir={name || !mobile ? undefined : "ltr"}>{first}</span>}
      {name && mobile && <span className="buyer-cell__mobile" dir="ltr">{mobile}</span>}
    </div>
  );
}
