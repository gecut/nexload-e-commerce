import { sql } from "@payloadcms/db-postgres";
import { type cmsOperations, pricingSnapshotSchema } from "@repo/contracts/cms";
import { orderEntity } from "@repo/schema/orders/order";
import { orderItemEntity } from "@repo/schema/orders/order-item";
import { commitTransaction, initTransaction, killTransaction, type PayloadRequest } from "payload";
import { match, P } from "ts-pattern";

import type { CMSOperationHandlers } from "@nexload-sdk/payload-operations/server";

import type { OrderItem } from "../../generated/payload-types";
import type { TransitionRefusal, TransitionTarget } from "./order-lifecycle";

import { postgresTransaction } from "../../lib/postgres-transaction";
import { stockOperationError } from "../catalog/stock-errors";
import { requireCustomer } from "../customer-assertion";
import { needsRefundDestination, orderRefunds, ordersNeedingRefundDestination, refundProjection } from "../payments/refunds";
import { type CommercePolicy, readCommercePolicy } from "../settings/commerce-policy";
import { toOrderSummary } from "./order-projection";
import {
  applyOrderTransition,
  hasVerifyingAttempt,
  logOrderTransitioned,
  orderSummaryContext,
  staffActor,
  type TransitionRequest,
  verifyingOrderIds,
} from "./order-transitions";

type OrderHandlers = CMSOperationHandlers<typeof cmsOperations>["orders"];

function relationId(value: number | { id: number }): number {
  return typeof value === "number" ? value : value.id;
}

type TransitionErrors = Parameters<OrderHandlers["transition"]>[0]["errors"];

function refusalError(errors: TransitionErrors, refusal: TransitionRefusal): Error {
  return match(refusal)
    .with("forbidden", () => errors.FORBIDDEN())
    .with(P.union("invalid-transition", "payment-in-progress", "policy", "tracking-required"), () => errors.CONFLICT())
    .exhaustive();
}

/** Applies one transition in its own transaction and returns the customer summary of the result. */
async function runTransition(
  req: PayloadRequest,
  errors: TransitionErrors,
  policy: CommercePolicy,
  request: TransitionRequest,
) {
  const started = await initTransaction(req);

  try {
    const result = await applyOrderTransition(req, request);

    if ("refused" in result) throw refusalError(errors, result.refused);
    const verifying = await hasVerifyingAttempt(req, request.orderId);
    const needsDestination = await needsRefundDestination(req, request.orderId);

    if (started) await commitTransaction(req);
    logOrderTransitioned(request, result.from, result.openedRefund);

    return toOrderSummary(result.order, orderSummaryContext(policy, verifying, needsDestination));
  } catch (error) {
    if (started) await killTransaction(req);

    throw stockOperationError(errors, error);
  }
}

/** Applies one transition for the staff user of the request; a non-staff caller is refused. */
async function runStaffTransition(
  req: PayloadRequest,
  orderId: string | number,
  to: TransitionTarget,
  input: { errors: TransitionErrors; reason?: string },
) {
  const staff = staffActor(req.user);

  if (!staff) throw input.errors.FORBIDDEN();
  const order = await req.payload.findByID({
    collection: "orders",
    depth: 0,
    id: orderId,
    overrideAccess: false,
    req,
  });

  return runTransition(req, input.errors, await readCommercePolicy(req), {
    ...staff,
    orderId: order.id,
    reason: input.reason,
    to,
  });
}

export function projectOrderItem(
  item: OrderItem,
) {
  const pricingSnapshot = pricingSnapshotSchema.parse(item.pricingSnapshot);
  const productSnapshot = orderItemEntity.fields.productSnapshot.schema.parse(item.productSnapshot);

  return {
    id: item.id,
    lineTotal: item.lineTotal,
    pricingSnapshot,
    productSnapshot,
    quantity: item.quantity,
    unitPrice: item.unitPrice,
  };
}

async function findCustomerOrder(
  customerId: string | number,
  orderId: string | number,
  req: PayloadRequest,
) {
  const order = await req.payload.findByID({
    collection: "orders",
    depth: 0,
    id: orderId,
    overrideAccess: false,
    req,
  });

  return relationId(order.customer) === Number(customerId) ? order : null;
}

export const orderHandlers: OrderHandlers = {
  async cancel({ errors, input, req, }) {
    await requireCustomer(req, errors, input.customerId);
    const policy = await readCommercePolicy(req);

    if (policy.cancellation.reasonRequired && !input.reason) throw errors.BAD_REQUEST();
    const order = await findCustomerOrder(input.customerId, input.orderId, req);

    if (!order) throw errors.FORBIDDEN();

    return runTransition(req, errors, policy, {
      actor: { kind: "customer", },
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
      where: { order: { equals: order.id, }, },
    });
    const refunds = await orderRefunds(req, order.id);
    const needsDestination = refunds.some((refund) => (
      refund.status === "pending" && !refund.destination?.sheba && !refund.destination?.cardNumber
    ));

    return {
      ...toOrderSummary(order, orderSummaryContext(policy, await hasVerifyingAttempt(req, order.id), needsDestination)),
      address: {
        ...order.shippingAddressSnapshot,
        fullAddress: [
          order.shippingAddressSnapshot.addressLine,
          `پلاک ${order.shippingAddressSnapshot.plaque}`,
          order.shippingAddressSnapshot.unit
            ? `واحد ${order.shippingAddressSnapshot.unit}`
            : null
        ].filter(Boolean).join("، "),
        phone: order.shippingAddressSnapshot.recipientPhone,
        receiverName: [
          order.shippingAddressSnapshot.recipientFirstName,
          order.shippingAddressSnapshot.recipientLastName
        ].join(" "),
      },
      discountSnapshot: orderEntity.fields.discountSnapshot.schema.parse(
        order.discountSnapshot ?? null,
      ),
      items: items.docs.map(projectOrderItem),
      refunds: refunds.map(refundProjection),
    };
  },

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

    return {
      items: result.docs.map((order) => toOrderSummary(
        order,
        orderSummaryContext(policy, verifying.has(order.id), needingDestination.has(order.id)),
      )),
      page: result.page ?? input.page,
      totalItems: result.totalDocs,
      totalPages: result.totalPages,
    };
  },

  async submitRefundDestination({ errors, input, req, }) {
    await requireCustomer(req, errors, input.customerId);
    const order = await findCustomerOrder(input.customerId, input.orderId, req);

    if (!order) throw errors.FORBIDDEN();
    const started = await initTransaction(req);

    try {
      // Locks the refund row, so a concurrent settle or reject either runs first or sees the destination.
      const locked = await postgresTransaction(req).execute<{ status: string }>(sql`
        SELECT payment_refunds.status
        FROM payment_refunds
        JOIN payments ON payments.id = payment_refunds.payment_id
        WHERE payment_refunds.id = ${input.refundId}
          AND payments.order_id = ${order.id}
        FOR UPDATE OF payment_refunds
      `);
      const row = locked.rows[0];

      if (!row) throw errors.FORBIDDEN();
      if (row.status !== "pending") throw errors.CONFLICT();
      // Deliberate overrideAccess exception: refunds have no update access; the customer and ownership checks above guard it.
      const updated = await req.payload.update({
        collection: "payment-refunds",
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
    return runStaffTransition(req, input.orderId, input.status, { errors, });
  },
};
