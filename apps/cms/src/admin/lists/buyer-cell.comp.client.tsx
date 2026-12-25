"use client";

import type { DefaultCellComponentProps } from "payload";

import { formatStaffMobile } from "@/shared/lib/staff-format.util";

import { TextCell } from "./_text-cell.comp";

/** The buyer as the order has stored them. */
type Buyer = { firstName?: null | string; lastName?: null | string; phone?: null | string };

/** Name and mobile of the buyer. Payload offers a group as a column only when it has a cell. */
export function BuyerCell(props: DefaultCellComponentProps) {
  const { firstName, lastName, phone } = (props.cellData ?? {}) as Buyer;
  const name = [firstName, lastName].filter(Boolean).join(" ");
  const mobile = phone ? formatStaffMobile(phone) : "";

  if (props.link) {
    return <TextCell {...props} text={[name, mobile].filter(Boolean).join(" ") || "—"} />;
  }

  return (
    <div className="buyer-cell">
      {(name || !mobile) && <span>{name || "—"}</span>}
      {mobile && <span className="buyer-cell__mobile" dir="ltr">{mobile}</span>}
    </div>
  );
}
