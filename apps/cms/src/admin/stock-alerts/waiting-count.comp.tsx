import type { DefaultServerCellComponentProps, UIFieldServerProps } from "payload";

import { isStaff } from "@/shared/lib";
import { formatStaffNumber, NO_VALUE } from "@/shared/lib/staff-format.util";

import { countWaitingCustomers, readWaitingCounts } from "./_waiting-count.service";

type WaitingCountCellProps = Omit<DefaultServerCellComponentProps, "rowData"> & { rowData?: { id?: number } };

/** The column of the models that says how many customers wait for each one. */
export async function WaitingCountCell({ payload, rowData }: WaitingCountCellProps) {
  // Payload draws the cell of a `ui` field on the form too, out of sight and without a row.
  if (rowData?.id === undefined) return null;
  const count = (await readWaitingCounts(payload)).get(rowData.id);

  return count === undefined ? NO_VALUE : formatStaffNumber(count);
}

/** The same number on the page of a model. The create form has no model yet. */
export async function WaitingCountField({ data, payload, req }: UIFieldServerProps) {
  const { id } = data as { id?: number };

  if (id === undefined || !isStaff(req.user)) return null;
  const count = await countWaitingCustomers(payload, id);

  return (
    <div className="field-type waiting-count">
      <div className="field-label">مشتری‌های منتظر</div>
      <div>{count === 0 ? "کسی منتظر این مدل نیست." : `${formatStaffNumber(count)} نفر`}</div>
      <div className="field-description">وقتی این مدل موجود شود، به این مشتری‌ها پیامک می‌رسد.</div>
    </div>
  );
}
