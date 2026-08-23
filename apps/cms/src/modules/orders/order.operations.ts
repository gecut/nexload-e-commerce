import { sql } from "@payloadcms/db-postgres";
import { cmsOperations } from "@repo/contracts/cms";
import { orderEntity } from "@repo/schema/orders/order";
import { orderItemEntity } from "@repo/schema/orders/order-item";
import { commitTransaction, initTransaction, killTransaction } from "payload";

import {
  lockOrderForUpdate,
  postgresTransaction,
} from "../../lib/postgres-transaction";
import { isStaff } from "../access";
import { hasValidCustomerAssertion } from "../customer-assertion";

import type { Order, OrderItem } from "../../generated/payload-types";
import type { CMSOperationHandlers } from "@nexload-sdk/payload-operations/server";

type OrderHandlers = CMSOperationHandlers<typeof cmsOperations>["orders"];

function relationId(value: number | { id: number }): number {
  return typeof value === "number" ? value : value.id;
}

function toOrderSummary(order: Order) {
  const status = order.status ?? "pending-payment";
  const availableActions: Array<"cancel" | "pay"> = [];
  if (status === "pending-payment") availableActions.push("pay", "cancel");

  return {
    availableActions,
    finalAmount: order.finalAmount ?? 0,
    id: order.id,
    status,
  };
}

export function projectOrderItem(
  item: OrderItem,
) {
  const pricingSnapshot = orderItemEntity.fields.pricingSnapshot.schema.parse(
    item.pricingSnapshot,
  );
  const productSnapshot = orderItemEntity.fields.productSnapshot.schema.parse(
    {
      ...item.productSnapshot,
      options: item.productSnapshot.options ?? [],
    },
  );
  return {
    id: item.id,
    lineTotal: item.lineTotal,
    pricingSnapshot,
    productSnapshot: {
      ...productSnapshot,
      options: productSnapshot.options,
    },
    quantity: item.quantity,
    unitPrice: item.unitPrice,
  };
}

async function findCustomerOrder(
  customerId: string | number,
  orderId: string | number,
  req: Parameters<OrderHandlers["getForCustomer"]>[0]["req"],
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
    if (!hasValidCustomerAssertion(req, input.customerId)) throw errors.FORBIDDEN();
    const started = await initTransaction(req);
    try {
      const order = await findCustomerOrder(input.customerId, input.orderId, req);
      if (!order) throw errors.FORBIDDEN();
      const locked = await lockOrderForUpdate(req, order.id);
      if (
        locked?.status !== "pending-payment"
        || locked.stockReleasedAt !== null
      ) throw errors.CONFLICT();

      const items = await req.payload.find({
        collection: "order-items",
        depth: 1,
        limit: 100,
        overrideAccess: false,
        req,
        where: { order: { equals: order.id, }, },
      });
      for (const item of items.docs) {
        if (!item.variant) continue;
        const variantId = typeof item.variant === "number"
          ? item.variant
          : item.variant.id;
        await postgresTransaction(req).execute(sql`
          UPDATE product_variants
          SET stock_quantity = stock_quantity + ${item.quantity}, updated_at = now()
          WHERE id = ${variantId}
        `);
      }
      const cancelledData = {
        status: "cancelled" as const,
        stockReleasedAt: new Date().toISOString(),
      };
      const cancelled = await req.payload.update({
        collection: "orders",
        data: cancelledData,
        id: order.id,
        overrideAccess: false,
        req,
        user: req.user,
      });
      await req.payload.create({
        collection: "order-events",
        data: {
          actorId: String(input.customerId),
          actorName: order.customerSnapshot
            ? `${order.customerSnapshot.firstName} ${order.customerSnapshot.lastName}`.trim()
            : "مشتری",
          actorType: "customer",
          metadata: { reason: input.reason, },
          order: order.id,
          type: "cancelled",
        },
        overrideAccess: false,
        req,
        user: req.user,
      });
      await req.payload.create({
        collection: "outbox-events",
        data: {
          aggregate: "order",
          aggregateId: String(order.id),
          nextAttemptAt: new Date().toISOString(),
          payload: { orderId: order.id, },
          status: "pending",
          type: "order.cancelled",
        },
        overrideAccess: false,
        req,
        user: req.user,
      });

      if (started) await commitTransaction(req);
      return toOrderSummary(cancelled);
    } catch (error) {
      if (started) await killTransaction(req);
      throw error;
    }
  },

  async getForCustomer({ errors, input, req, }) {
    if (!hasValidCustomerAssertion(req, input.customerId)) throw errors.FORBIDDEN();
    const order = await findCustomerOrder(input.customerId, input.orderId, req);
    if (!order) throw errors.NOT_FOUND();
    const items = await req.payload.find({
      collection: "order-items",
      depth: 0,
      limit: 100,
      overrideAccess: false,
      req,
      where: { order: { equals: order.id, }, },
    });

    return {
      ...toOrderSummary(order),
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
    };
  },

  async listForCustomer({ errors, input, req, }) {
    if (!hasValidCustomerAssertion(req, input.customerId)) throw errors.FORBIDDEN();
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
    return {
      items: result.docs.map(toOrderSummary),
      page: result.page ?? input.page,
      totalItems: result.totalDocs,
      totalPages: result.totalPages,
    };
  },

  async transition({ errors, input, req, }) {
    if (!isStaff(req.user)) throw errors.FORBIDDEN();
    const allowedPrevious = {
      delivered: "shipped",
      processing: "paid",
      shipped: "processing",
    } as const;
    const started = await initTransaction(req);
    try {
      const order = await req.payload.findByID({
        collection: "orders",
        depth: 0,
        id: input.orderId,
        overrideAccess: false,
        req,
      });
      const locked = await lockOrderForUpdate(req, order.id);
      if (locked?.status !== allowedPrevious[input.status]) {
        throw errors.CONFLICT();
      }
      const updated = await req.payload.update({
        collection: "orders",
        data: { status: input.status, },
        id: order.id,
        overrideAccess: false,
        req,
        user: req.user,
      });
      await req.payload.create({
        collection: "order-events",
        data: {
          actorId: String(req.user!.id),
          actorName: req.user && "firstName" in req.user
            ? [req.user.firstName, req.user.lastName].filter(Boolean).join(" ") || "کارمند"
            : "کارمند",
          actorType: "staff",
          metadata: {},
          order: order.id,
          type: input.status,
        },
        overrideAccess: false,
        req,
        user: req.user,
      });
      await req.payload.create({
        collection: "outbox-events",
        data: {
          aggregate: "order",
          aggregateId: String(order.id),
          nextAttemptAt: new Date().toISOString(),
          payload: { orderId: order.id, },
          status: "pending",
          type: `order.${input.status}`,
        },
        overrideAccess: false,
        req,
        user: req.user,
      });
      if (started) await commitTransaction(req);
      return toOrderSummary(updated);
    } catch (error) {
      if (started) await killTransaction(req);
      throw error;
    }
  },
};
