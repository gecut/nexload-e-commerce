import type { cmsOperations, OrderReceipt } from "@repo/contracts/cms";
import type { PayloadRequest } from "payload";

import type { CMSOperationHandlers } from "@nexload-sdk/payload-operations/server";

import { requireCustomer } from "@/modules/auth";
import { readContactChannels } from "@/modules/content";
import { customerOrderRefunds } from "@/modules/refunds";
import { readStoreSettings } from "@/modules/settings";
import { relationId } from "@/shared/lib";

import type { Order } from "../../generated/payload-types";

import { orderPaidAt } from "./paid-at.service";
import { toOrderReceipt } from "./receipt.mapper";

type OrderHandlers = CMSOperationHandlers<typeof cmsOperations>["orders"];

/** The order as the user of the request may read it; null when there is none. */
function findOrder(req: PayloadRequest, orderId: number | string): Promise<null | Order> {
  return req.payload.findByID({
    collection: "orders",
    depth: 0,
    disableErrors: true,
    id: orderId,
    overrideAccess: false,
    req,
  });
}

/** The shop as it is today: its name and the first phone number of its contact channels. */
async function seller(req: PayloadRequest): Promise<OrderReceipt["seller"]> {
  const [{ storeName }, { channels }] = await Promise.all([readStoreSettings(req), readContactChannels(req)]);

  return { name: storeName, phone: channels.find(({ kind }) => kind === "phone")?.handle ?? null, };
}

/** The receipt of an order. The caller proves who may read the order. */
async function readReceipt(req: PayloadRequest, order: Order): Promise<OrderReceipt> {
  const items = await req.payload.find({
    collection: "order-items",
    depth: 0,
    overrideAccess: false,
    // A receipt without its last lines would not add up.
    pagination: false,
    req,
    sort: "id",
    where: { order: { equals: order.id, }, },
  });

  return toOrderReceipt(order, {
    items: items.docs,
    paidAt: await orderPaidAt(req, order.id),
    // An employee may not read refunds, yet an invoice that hides one is wrong. The receipt gives the amount and the
    // date of a finished transfer, which the invoice of the customer shows too, and never the account or the reason.
    refunds: await customerOrderRefunds(req, order.id),
    seller: await seller(req),
  });
}

/** The receipt of a paid order for its customer. */
export const getReceiptForCustomerHandler: OrderHandlers["getReceiptForCustomer"] = async ({ errors, input, req, }) => {
  await requireCustomer(req, errors, input.customerId);
  const order = await findOrder(req, input.orderId);

  if (!order || relationId(order.customer) !== Number(input.customerId)) throw errors.NOT_FOUND();
  const receipt = await readReceipt(req, order);

  if (receipt.paidAt === null) throw errors.CONFLICT();

  return receipt;
};

/** The same receipt for the panel. Staff may print an order that is not paid; its empty `paidAt` says so. */
export const getStaffReceiptHandler: OrderHandlers["getStaffReceipt"] = async ({ errors, input, req, }) => {
  const order = await findOrder(req, input.orderId);

  if (!order) throw errors.NOT_FOUND();

  return readReceipt(req, order);
};
