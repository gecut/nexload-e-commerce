import { commitTransaction, initTransaction, killTransaction, type PayloadRequest } from "payload";

import { requireCustomer } from "@/modules/auth";
import { readCommercePolicy } from "@/modules/settings";
import { cleanupStagedFiles, lockOrderForUpdate, relationId, stagedFiles } from "@/shared/lib";

import type { Order } from "../../generated/payload-types";
import type { ReturnHandlers } from "./return.types";

import { acceptsReturnRequest, returnEligibility } from "./_eligibility.service";
import { decodePhoto, stageReturnPhoto, UnreadablePhotoError } from "./_photo-file.service";
import { findReturn, logReturnMilestone, queueReturnEvent, returnProjection } from "./_request-write.service";
import { returnLinesByOrder } from "./order-lines.service";
import { orderLineNames } from "./order-return.mapper";

/** The order when it belongs to the customer; for anyone else it does not exist. */
async function findOwnOrder(req: PayloadRequest, customerId: number, orderId: number | string): Promise<Order | null> {
  const order = await req.payload.findByID({
    collection: "orders",
    depth: 0,
    disableErrors: true,
    id: orderId,
    overrideAccess: false,
    req,
  });

  return order && relationId(order.customer) === customerId ? order : null;
}

export const optionsHandler: ReturnHandlers["options"] = async ({ errors, input, req, }) => {
  const customer = await requireCustomer(req, errors, input.customerId);
  const order = await findOwnOrder(req, customer.id, input.orderId);

  if (!order) throw errors.NOT_FOUND();
  const { returns: policy } = await readCommercePolicy(req);
  const lines = (await returnLinesByOrder(req, policy, [order.id])).get(order.id) ?? [];
  const eligibility = returnEligibility({ lines, now: new Date(), order, policy, });

  return {
    acceptedReasons: policy.acceptedReasons,
    conditionText: policy.conditionText,
    deadline: eligibility.deadline?.toISOString() ?? null,
    items: eligibility.lines.flatMap((line) => (
      lines.filter(({ id }) => id === line.id).map(({ item }) => ({ ...orderLineNames(item), ...line, }))
    )),
    refusal: eligibility.refusal,
  };
};

export const createHandler: ReturnHandlers["create"] = async ({ errors, input, req, }) => {
  const customer = await requireCustomer(req, errors, input.customerId);
  const own = await findOwnOrder(req, customer.id, input.orderId);

  if (!own) throw errors.NOT_FOUND();
  const started = await initTransaction(req);
  const staged = stagedFiles(req, "return-photos");

  try {
    const photos = input.photos.map(({ contentBase64 }) => decodePhoto(contentBase64));

    // Two requests for the last unit come here one after the other, so the second reads the first.
    await lockOrderForUpdate(req, own.id);
    const order = await findOwnOrder(req, customer.id, own.id);

    if (!order) throw errors.NOT_FOUND();
    const { returns: policy } = await readCommercePolicy(req);
    const lines = (await returnLinesByOrder(req, policy, [order.id])).get(order.id) ?? [];
    const request = { orderItemId: Number(input.orderItemId), quantity: input.quantity, reason: input.reason, };

    if (!acceptsReturnRequest(returnEligibility({ lines, now: new Date(), order, policy, }), policy, request)) {
      throw errors.CONFLICT();
    }
    const { id: returnId } = await req.payload.create({
      collection: "order-returns",
      data: {
        customer: customer.id,
        description: input.description,
        order: order.id,
        orderItem: request.orderItemId,
        quantity: request.quantity,
        reason: request.reason,
        status: "pending",
      },
      // Deliberate overrideAccess exception: requests have no create access; the customer and the order are checked above.
      overrideAccess: true,
      req,
    });

    for (const data of photos) await stageReturnPhoto(req, staged, { data, returnId, });
    await queueReturnEvent(req, { payload: { orderId: order.id, returnId, }, type: "return.requested", });
    // The row that `create` returns does not know its photos yet.
    const row = await findReturn(req, returnId);

    if (!row) throw new Error("RETURN_NOT_STORED");
    const created = await returnProjection(req, row);

    if (started) await commitTransaction(req);
    logReturnMilestone("requested", { orderId: order.id, returnId, });

    return created;
  } catch (error) {
    if (started) await killTransaction(req);
    await cleanupStagedFiles(staged);

    throw error instanceof UnreadablePhotoError ? errors.BAD_REQUEST({ cause: error, }) : error;
  }
};
