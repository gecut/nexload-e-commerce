import type { DefaultServerCellComponentProps, Payload, PayloadRequest, UIFieldServerProps } from "payload";

import { Button, Link } from "@payloadcms/ui";

import { listUrl } from "@/admin/work-queues/list-url.util";
import { isAdmin, relationId } from "@/shared/lib";
import { NO_VALUE } from "@/shared/lib/staff-format.util";

const LABEL = "باز کردن سفارش";

/** What this needs of a refund: a list row and a form hold its payment as an id or as the whole document. */
type Refund = { payment?: number | { id: number } | null };

/** The page of the order, or custom order, that the refunded payment was for. */
async function orderUrl(
  payload: Payload,
  { payment }: Refund,
  reader: { overrideAccess: false; user: PayloadRequest["user"] } | { overrideAccess: true },
): Promise<null | string> {
  if (!payment) return null;

  const target = await payload.findByID({
    ...reader,
    collection: "payments",
    depth: 0,
    disableErrors: true,
    id: relationId(payment),
    select: { customOrder: true, order: true },
  });

  if (target?.order) return `${listUrl("orders")}/${relationId(target.order)}`;

  return target?.customOrder ? `${listUrl("custom-orders")}/${relationId(target.customOrder)}` : null;
}

/** The column of the refund list that opens the order. */
export async function RefundOrderLinkCell({
  payload,
  rowData,
}: Omit<DefaultServerCellComponentProps, "rowData"> & { rowData?: Refund }) {
  // Payload draws the cell of a `ui` field on the form too, out of sight and without a row.
  if (!rowData) return null;

  // Deliberate overrideAccess exception: the Cell gets no user. `rowData` can be invented by any staff member in a
  // hand-made call, so show only what all staff may read: the order of a payment.
  const href = await orderUrl(payload, rowData, { overrideAccess: true });

  return href ? <Link href={href} prefetch={false}>{LABEL}</Link> : NO_VALUE;
}

/**
 * The button on the page of a refund that opens the order, because a refund is settled there. Only a pending refund
 * says so: for a settled one the order shows no form any more.
 */
export async function RefundOrderLinkField({ data, payload, req }: UIFieldServerProps) {
  if (!isAdmin(req.user)) return null;

  const refund = data as Refund & { status?: string };
  const href = await orderUrl(payload, refund, { overrideAccess: false, user: req.user });

  return (
    <div className="field-type">
      {href ? (
        <>
          <Button el="link" margin={false} to={href}>{LABEL}</Button>
          {refund.status === "pending" && (
            <div className="field-description">واریز یا رد را داخل سفارش ثبت کنید.</div>
          )}
        </>
      ) : NO_VALUE}
    </div>
  );
}
