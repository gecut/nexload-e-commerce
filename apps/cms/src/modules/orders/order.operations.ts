import type { cmsOperations } from "@repo/contracts/cms";

import { commitTransaction, initTransaction, killTransaction, type PayloadRequest } from "payload";
import { match } from "ts-pattern";

import type { CMSOperationHandlers } from "@nexload-sdk/payload-operations/server";

import { requireCustomer } from "@/modules/auth";
import {
  awaitsRefundDestination,
  customerOrderRefunds,
  lockOrderRefundStatus,
  ordersNeedingRefundDestination,
  refundProjection,
} from "@/modules/refunds";
import { customerOrderReturns, ordersTakingReturns } from "@/modules/returns";
import { readCommercePolicy } from "@/modules/settings";
import { relationId, staffActor } from "@/shared/lib";

import { getReceiptForCustomerHandler, getStaffReceiptHandler } from "./_receipt.operations";
import { getStaffViewHandler } from "./_staff-view.operations";
import { applyTrackingCode, logTrackingCodeSet } from "./_tracking-code.service";
import { runStaffTransition, runTransition, writeOrderInTransaction } from "./_transition-runner.service";
import { toOrderDetail, toOrderSummary } from "./order.mapper";
import { orderPaidAt } from "./paid-at.service";
import { hasVerifyingAttempt, orderSummaryContext, verifyingOrderIds } from "./summary-context.service";

type OrderHandlers = CMSOperationHandlers<typeof cmsOperations>["orders"];

async function findCustomerOrder(
  customerId: string | number,
  orderId: string | number,
  req: PayloadRequest,
) {
  const order = await req.payload.findByID({
    collection: "orders",
    depth: 0,
    disableErrors: true,
    id: orderId,
    overrideAccess: false,
    req,
  });

  return order && relationId(order.customer) === Number(customerId) ? order : null;
}

export const orderHandlers: OrderHandlers = {
  async cancel({ errors, input, req, }) {
    await requireCustomer(req, errors, input.customerId);
    const policy = await readCommercePolicy(req);

    if (policy.cancellation.reasonRequired && !input.reason) throw errors.BAD_REQUEST();
    const order = await findCustomerOrder(input.customerId, input.orderId, req);

    if (!order) throw errors.FORBIDDEN();

    return runTransition(req, errors, policy, {
      actor: { cancelUntil: policy.cancellation.customerCancelUntil, kind: "customer", },
      actorId: String(input.customerId),
      actorName: `${order.customerSnapshot.firstName} ${order.customerSnapshot.lastName}`.trim(),
      orderId: order.id,
      reason: input.reason,
      to: "cancelled",
    });
  },

  async cancelByStaff({ errors, input, req, }) {
    return runStaffTransition(req, input.orderId, "cancelled", { errors, reason: input.reason, });
  },

  async getForCustomer({ errors, input, req, }) {
    await requireCustomer(req, errors, input.customerId);
    const order = await findCustomerOrder(input.customerId, input.orderId, req);

    if (!order) throw errors.NOT_FOUND();
    const policy = await readCommercePolicy(req);
    const items = await req.payload.find({
      collection: "order-items",
      depth: 0,
      limit: 100,
      overrideAccess: false,
      req,
      // The order in which the customer placed them, as on the receipt; the default is the newest first.
      sort: "id",
      where: { order: { equals: order.id, }, },
    });
    const refunds = await customerOrderRefunds(req, order.id);

    return toOrderDetail(order, {
      context: orderSummaryContext(policy, {
        needsRefundDestination: awaitsRefundDestination(refunds),
        takesReturns: (await ordersTakingReturns(req, policy.returns, [order])).has(order.id),
        verifying: await hasVerifyingAttempt(req, order.id),
      }),
      items: items.docs,
      paidAt: await orderPaidAt(req, order.id),
      refunds,
      returns: await customerOrderReturns(req, order.id, items.docs),
    });
  },

  getReceiptForCustomer: getReceiptForCustomerHandler,

  getStaffReceipt: getStaffReceiptHandler,

  getStaffView: getStaffViewHandler,

  async listForCustomer({ errors, input, req, }) {
    await requireCustomer(req, errors, input.customerId);
    const policy = await readCommercePolicy(req);
    const result = await req.payload.find({
      collection: "orders",
      depth: 0,
      limit: input.pageSize,
      overrideAccess: false,
      page: input.page,
      req,
      sort: "-createdAt",
      where: { customer: { equals: input.customerId, }, },
    });

    const orderIds = result.docs.map((order) => order.id);
    const verifying = await verifyingOrderIds(req, orderIds);
    const needingDestination = await ordersNeedingRefundDestination(req, orderIds);
    const takingReturns = await ordersTakingReturns(req, policy.returns, result.docs);

    return {
      items: result.docs.map((order) => toOrderSummary(
        order,
        orderSummaryContext(policy, {
          needsRefundDestination: needingDestination.has(order.id),
          takesReturns: takingReturns.has(order.id),
          verifying: verifying.has(order.id),
        }),
      )),
      page: result.page ?? input.page,
      totalItems: result.totalDocs,
      totalPages: result.totalPages,
    };
  },

  async setTrackingCode({ errors, input, req, }) {
    const staff = staffActor(req.user);

    if (!staff) throw errors.FORBIDDEN();
    // The same access-checked read as `runStaffTransition`, before the locked write that overrides access.
    const order = await req.payload.findByID({
      collection: "orders",
      depth: 0,
      disableErrors: true,
      id: input.orderId,
      overrideAccess: false,
      req,
    });

    if (!order) throw errors.NOT_FOUND();

    return writeOrderInTransaction(req, await readCommercePolicy(req), {
      async apply() {
        const result = await applyTrackingCode(req, { actor: staff, orderId: order.id, trackingCode: input.trackingCode, });

        if ("refused" in result) {
          throw match(result.refused)
            .with("conflict", () => errors.CONFLICT())
            .with("not-found", () => errors.NOT_FOUND())
            .exhaustive();
        }

        return result;
      },
      log: (result) => logTrackingCodeSet(result.order.id, result.correction),
      toError: (error) => error,
    });
  },

  async submitRefundDestination({ errors, input, req, }) {
    await requireCustomer(req, errors, input.customerId);
    const order = await findCustomerOrder(input.customerId, input.orderId, req);

    if (!order) throw errors.FORBIDDEN();
    const started = await initTransaction(req);

    try {
      const status = await lockOrderRefundStatus(req, { orderId: order.id, refundId: input.refundId, });

      if (status === null) throw errors.FORBIDDEN();
      if (status !== "pending") throw errors.CONFLICT();
      // Deliberate overrideAccess exception: refunds have no update access; the customer and ownership checks above guard it.
      const updated = await req.payload.update({
        collection: "order-refunds",
        data: {
          destination: {
            cardNumber: input.cardNumber ?? null,
            holderName: input.holderName,
            sheba: input.sheba ?? null,
          },
        },
        id: input.refundId,
        overrideAccess: true,
        req,
      });

      if (started) await commitTransaction(req);

      return refundProjection(updated);
    } catch (error) {
      if (started) await killTransaction(req);
      throw error;
    }
  },

  async transition({ errors, input, req, }) {
    // A tracking code belongs only to the shipment; with any other target it would be silently dropped.
    if (input.trackingCode !== undefined && input.status !== "shipped") throw errors.BAD_REQUEST();

    return runStaffTransition(req, input.orderId, input.status, { errors, trackingCode: input.trackingCode, });
  },
};
