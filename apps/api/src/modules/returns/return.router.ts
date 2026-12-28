import { Buffer } from "node:buffer";

import {
  cms,
  consumeRateLimit,
  customerCmsOptions,
  protectedProcedures,
  requestClientIdentity
} from "@/shared/lib";

import { photoMimeType } from "./_photo-content.util";

/** The path of `returns.create` under the RPC prefix. */
export const RETURN_CREATE_PATH = /^\/rpc\/orders\/[^/]+\/returns$/u;

const CREATE_LIMIT = 10;
const CREATE_WINDOW_MS = 10 * 60_000;

export const returnRouter = {
  /**
   * The contract has checked the number and the size of the photos; here the content of each one is checked. The CMS
   * decides whether the return is possible and stores new images. The request has no idempotency key, so a call that
   * failed is never sent again from here.
   */
  create: protectedProcedures.returns.create.handler(async ({ context, errors, input, }) => {
    if (!consumeRateLimit(
      `return-create-client:${requestClientIdentity(context)}`, CREATE_LIMIT, CREATE_WINDOW_MS
    ) || !consumeRateLimit(
      `return-create:${context.session.userId}`, CREATE_LIMIT, CREATE_WINDOW_MS
    )) {
      throw errors.RATE_LIMITED();
    }

    const { orderId, photos, request, } = input;
    const contents = await Promise.all(photos.map(async (photo) => new Uint8Array(await photo.arrayBuffer())));

    if (contents.some((bytes) => photoMimeType(bytes) === null)) {
      throw errors.BAD_REQUEST({ message: "فقط عکس با فرمت JPEG، PNG یا WebP بفرستید.", });
    }

    return cms.operations.returns.create(
      {
        ...request,
        customerId: context.session.userId,
        orderId,
        photos: contents.map((bytes) => ({ contentBase64: Buffer.from(bytes).toString("base64"), })),
      }, customerCmsOptions(context)
    );
  }),
  options: protectedProcedures.returns.options.handler(({ context, input, }) => cms.operations.returns.options(
    { customerId: context.session.userId, ...input, }, customerCmsOptions(context)
  )),
};
