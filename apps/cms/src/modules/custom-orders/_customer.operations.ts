import type { PayloadRequest } from "payload";

import { requireCustomer } from "@/modules/auth";
import { isStaff, relationId } from "@/shared/lib";

import type { CustomOrder, CustomOrderFile } from "../../generated/payload-types";
import type { CustomOrderHandlers } from "./custom-order.types";

import { createCustomOrder } from "./_create.operations";
import { readArtworkFile } from "./_file.service";
import { capturedAmount, customOrderPayments } from "./_payment-state.service";
import { toCustomOrderDetail, toCustomOrderSummary } from "./custom-order.mapper";

type CustomerHandlers = Pick<CustomOrderHandlers, "create" | "downloadFile" | "getForCustomer" | "listForCustomer">;

/** The custom order when the customer owns it; null otherwise, so another customer's order reads as missing. */
async function findCustomerOrder(req: PayloadRequest, customerId: number | string, customOrderId: number | string): Promise<CustomOrder | null> {
  const customOrder = await req.payload.findByID({
    collection: "custom-orders",
    depth: 0,
    disableErrors: true,
    id: customOrderId,
    overrideAccess: false,
    req,
  });

  return customOrder && relationId(customOrder.customer) === Number(customerId) ? customOrder : null;
}

/** Every artwork file of a custom order, oldest first. Files have no read access: the caller checked the owner or staff. */
async function customOrderFiles(req: PayloadRequest, customOrderId: number): Promise<CustomOrderFile[]> {
  const files = await req.payload.find({
    collection: "custom-order-files",
    depth: 0,
    overrideAccess: true,
    pagination: false,
    req,
    sort: ["createdAt", "id"],
    where: { customOrder: { equals: customOrderId, }, },
  });

  return files.docs;
}

export const customerHandlers: CustomerHandlers = {
  async create({ errors, input, req, }) {
    // `apps/api` forwards the bytes base64-encoded in the JSON body; the create checks their extension and size.
    const files = input.files.map((file) => ({
      data: new Uint8Array(Buffer.from(file.contentBase64, "base64")),
      filename: file.filename,
      placementCode: file.placementCode,
    }));

    return createCustomOrder({ errors, files, input, req, });
  },

  async downloadFile({ errors, input, req, }) {
    const found = await req.payload.find({
      collection: "custom-order-files",
      depth: 0,
      limit: 1,
      // Files have no read access; the owner or staff check below is the authorization.
      overrideAccess: true,
      req,
      where: { id: { equals: input.fileId, }, },
    });
    const file = found.docs[0];

    if (input.customerId === undefined) {
      if (!isStaff(req.user)) throw errors.FORBIDDEN();
    } else {
      await requireCustomer(req, errors, input.customerId);
      // Another customer's file reads as missing, like a file that does not exist.
      if (!file || !await findCustomerOrder(req, input.customerId, relationId(file.customOrder))) throw errors.NOT_FOUND();
    }
    if (!file?.filename || !file.mimeType) throw errors.NOT_FOUND();

    return {
      contentBase64: Buffer.from(await readArtworkFile(req, file)).toString("base64"),
      filename: file.filename,
      mimeType: file.mimeType,
    };
  },

  async getForCustomer({ errors, input, req, }) {
    await requireCustomer(req, errors, input.customerId);
    const customOrder = await findCustomerOrder(req, input.customerId, input.customOrderId);

    if (!customOrder) throw errors.NOT_FOUND();
    const [adjustments, files, payments] = await Promise.all([
      req.payload.find({
        collection: "custom-order-adjustments",
        depth: 0,
        overrideAccess: false,
        pagination: false,
        req,
        sort: ["createdAt", "id"],
        where: { customOrder: { equals: customOrder.id, }, },
      }),
      customOrderFiles(req, customOrder.id),
      customOrderPayments(req, customOrder.id),
    ]);

    return toCustomOrderDetail(customOrder, {
      adjustments: adjustments.docs,
      balancePaid: capturedAmount(payments, "balance"),
      depositPaid: capturedAmount(payments, "deposit"),
      files,
      payments,
    });
  },

  async listForCustomer({ errors, input, req, }) {
    await requireCustomer(req, errors, input.customerId);
    const result = await req.payload.find({
      collection: "custom-orders",
      depth: 0,
      limit: input.pageSize,
      overrideAccess: false,
      page: input.page,
      req,
      sort: "-createdAt",
      where: { customer: { equals: input.customerId, }, },
    });

    return {
      items: result.docs.map((customOrder) => toCustomOrderSummary(customOrder)),
      page: result.page ?? input.page,
      totalItems: result.totalDocs,
      totalPages: result.totalPages,
    };
  },
};
