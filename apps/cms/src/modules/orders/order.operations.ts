import { type cmsOperations, pricingSnapshotSchema } from "@repo/contracts/cms";
import { orderEntity } from "@repo/schema/orders/order";
import { orderItemEntity } from "@repo/schema/orders/order-item";
import { commitTransaction, initTransaction, killTransaction, type PayloadRequest } from "payload";
import { match, P } from "ts-pattern";

import type { CMSOperationHandlers } from "@nexload-sdk/payload-operations/server";

import type { Order, OrderItem } from "../../generated/payload-types";
import type { TransitionRefusal, TransitionTarget } from "./order-lifecycle";

import { stockOperationError } from "../catalog/stock-errors";
import { requireCustomer } from "../customer-assertion";
import {
  hasRefundDestination,
  lockOrderRefundStatus,
  needsRefundDestination,
  orderRefunds,
  ordersNeedingRefundDestination,
  refundProjection,
} from "../payments/refunds";
import { type CommercePolicy, readCommercePolicy } from "../settings/commerce-policy";
import { toOrderSummary } from "./order-projection";
import {
  applyOrderTransition,
  applyTrackingCode,
  hasVerifyingAttempt,
  logOrderTransitioned,
  logTrackingCodeSet,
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

/**
 * Runs one order write in its own transaction and returns the customer summary of the written order.
 * `apply` throws to refuse; `log` runs after the commit; `toError` maps what the transaction threw.
 */
async function writeOrderInTransaction<T extends { order: Order }>(
  req: PayloadRequest,
  policy: CommercePolicy,
  steps: { apply: () => Promise<T>; log: (result: T) => void; toError: (error: unknown) => unknown },
) {
  const started = await initTransaction(req);

  try {
    const result = await steps.apply();
    const verifying = await hasVerifyingAttempt(req, result.order.id);
    const needsDestination = await needsRefundDestination(req, result.order.id);

    if (started) await commitTransaction(req);
    steps.log(result);

    return toOrderSummary(result.order, orderSummaryContext(policy, { needsRefundDestination: needsDestination, verifying, }));
  } catch (error) {
    if (started) await killTransaction(req);

    throw steps.toError(error);
  }
}

/** Applies one transition in its own transaction and returns the customer summary of the result. */
function runTransition(
  req: PayloadRequest,
  errors: TransitionErrors,
  policy: CommercePolicy,
  request: TransitionRequest,
) {
  return writeOrderInTransaction(req, policy, {
    async apply() {
      const result = await applyOrderTransition(req, request);

      if ("refused" in result) throw refusalError(errors, result.refused);

      return result;
    },
    log: (result) => logOrderTransitioned(request, result.from, result.openedRefund),
    toError: (error) => stockOperationError(errors, error),
  });
}

/** Applies one transition for the staff user of the request; a non-staff caller is refused. */
async function runStaffTransition(
  req: PayloadRequest,
  orderId: string | number,
  to: TransitionTarget,
  input: { errors: TransitionErrors; reason?: string; trackingCode?: string },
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
    trackingCode: input.trackingCode,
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
    const needsDestination = refunds.some((refund) => refund.status === "pending" && !hasRefundDestination(refund));

    return {
      ...toOrderSummary(order, orderSummaryContext(policy, {
        needsRefundDestination: needsDestination,
        verifying: await hasVerifyingAttempt(req, order.id),
      })),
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
        orderSummaryContext(policy, {
          needsRefundDestination: needingDestination.has(order.id),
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
      id: input.orderId,
      overrideAccess: false,
      req,
    });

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
    // A tracking code belongs only to the shipment; with any other target it would be silently dropped.
    if (input.trackingCode !== undefined && input.status !== "shipped") throw errors.BAD_REQUEST();

    return runStaffTransition(req, input.orderId, input.status, { errors, trackingCode: input.trackingCode, });
  },
};
