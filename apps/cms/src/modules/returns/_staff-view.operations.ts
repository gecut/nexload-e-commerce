import type { PayloadRequest } from "payload";

import { orderRefundableAmount, refundProjection } from "@/modules/refunds";
import { isAdmin, isStaff, relationId } from "@/shared/lib";

import type { OrderReturn } from "../../generated/payload-types";
import type { ReturnHandlers } from "./return.types";

import { findReturn } from "./_request-write.service";
import { returnActions } from "./_staff-actions.util";
import { toOrderReturn } from "./order-return.mapper";

/** The name of a colleague; null for nobody, or for an account that was deleted since. */
async function staffName(req: PayloadRequest, staff: OrderReturn["decidedBy"]): Promise<string | null> {
  if (!staff) return null;
  const row = await req.payload.findByID({
    collection: "staff",
    depth: 0,
    disableErrors: true,
    id: relationId(staff),
    // Deliberate overrideAccess exception: support may not open the accounts of colleagues, but reads who decided.
    overrideAccess: true,
    req,
    select: { firstName: true, lastName: true, },
  });

  return row ? `${row.firstName} ${row.lastName}`.trim() || null : null;
}

/** The refund that was recorded at the end, read with the admin's own access. */
async function recordedRefund(req: PayloadRequest, refund: OrderReturn["refund"]) {
  if (!refund) return null;

  return refundProjection(await req.payload.findByID({
    collection: "order-refunds",
    depth: 0,
    id: relationId(refund),
    overrideAccess: false,
    req,
    user: req.user,
  }));
}

export const getStaffViewHandler: ReturnHandlers["getStaffView"] = async ({ errors, input, req, }) => {
  if (!isStaff(req.user)) throw errors.FORBIDDEN();
  const row = await findReturn(req, input.returnId);

  if (!row) throw errors.NOT_FOUND();
  const access = { depth: 0, overrideAccess: false, req, user: req.user, } as const;
  const order = await req.payload.findByID({ ...access, collection: "orders", id: relationId(row.order), });
  const item = await req.payload.findByID({ ...access, collection: "order-items", id: relationId(row.orderItem), });
  // Money that went back is read by admins only, and only they close a request.
  const admin = isAdmin(req.user);

  return {
    actions: admin ? returnActions(row.status) : [],
    closedByName: await staffName(req, row.closedBy),
    customer: {
      mobile: order.customerSnapshot.phone,
      name: `${order.customerSnapshot.firstName} ${order.customerSnapshot.lastName}`.trim(),
    },
    decidedByName: await staffName(req, row.decidedBy),
    line: {
      lineTotal: item.lineTotal,
      quantity: item.quantity,
      sku: item.productSnapshot.sku,
      unitPrice: item.unitPrice,
    },
    order: { id: order.id, number: order.number, status: order.status ?? "pending-payment", },
    refund: admin ? await recordedRefund(req, row.refund) : null,
    refundableAmount: admin ? await orderRefundableAmount(req, order.id) : null,
    request: toOrderReturn(row, item),
  };
};
