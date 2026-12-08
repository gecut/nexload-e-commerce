import { Buffer } from "node:buffer";

import { match } from "ts-pattern";

import {
  cms,
  consumeRateLimit,
  customerCmsOptions,
  protectedProcedures,
  publicProcedures,
  requestClientIdentity
} from "@/shared/lib";
import { toPersianDigits } from "@nexload-sdk/persian/digits";

import { type ArtworkRejection, validateArtworkFile } from "./_file-validation.util";

const CREATE_LIMIT = 10;
const CREATE_WINDOW_MS = 10 * 60_000;
const MAX_FILENAME_LENGTH = 255;

function rejectionMessage (
  reason: ArtworkRejection, maxFileSizeMb: number
): string {
  return match(reason)
    .with("extension", () => "فرمت فایل مجاز نیست")
    .with("size", () => `حجم فایل بیشتر از ${toPersianDigits(maxFileSizeMb)} مگابایت است`)
    .with("signature", "unsafe-svg", () => "فایل خراب یا ناامن است")
    .exhaustive();
}

export const customOrderRouter = {
  /**
   * Checks the rate limits, then that every selected placement has exactly one file and every file belongs to a
   * selected placement, then each file against the CMS settings. The CMS prices and stores the order.
   */
  create: protectedProcedures.customOrders.create.handler(async ({ context, errors, input, }) => {
    const identity = requestClientIdentity(context);
    const allowed = consumeRateLimit(
      `custom-order-create:customer:${context.session.userId}`, CREATE_LIMIT, CREATE_WINDOW_MS
    ) && consumeRateLimit(
      `custom-order-create:ip:${identity}`, CREATE_LIMIT, CREATE_WINDOW_MS
    );

    if (!allowed) throw errors.RATE_LIMITED();

    const { files, order, } = input;
    const fileByPlacement = new Map(Object.entries(files));
    const placementCodes = new Set(order.placements.map((placement) => placement.code));

    if (order.placements.some((placement) => !fileByPlacement.has(placement.code))) {
      throw errors.BAD_REQUEST({ message: "برای هر جایگاه انتخاب‌شده یک فایل طرح لازم است.", });
    }
    if ([...fileByPlacement.keys()].some((code) => !placementCodes.has(code))) {
      throw errors.BAD_REQUEST({ message: "فایل برای جایگاهی ارسال شده که انتخاب نشده است.", });
    }

    const artwork = [...fileByPlacement.entries()];
    let uploads: { contentBase64: string; filename: string; placementCode: string }[] = [];

    if (artwork.length > 0) {
      const { settings, } = await cms.operations.customOrders.getCatalog({});
      const rules = { allowedExtensions: settings.allowedFileExtensions, maxFileSizeMb: settings.maxFileSizeMb, };
      const contents = await Promise.all(artwork.map(async ([, file]) => new Uint8Array(await file.arrayBuffer())));

      uploads = artwork.map(([placementCode, file], index) => {
        const bytes = contents[index] ?? new Uint8Array();

        if (file.name.length > MAX_FILENAME_LENGTH) {
          throw errors.BAD_REQUEST({ message: "نام فایل بیش از حد طولانی است.", });
        }
        const verdict = validateArtworkFile(
          { bytes, name: file.name, size: file.size, }, rules
        );

        if (!verdict.ok) {
          throw errors.BAD_REQUEST({ message: rejectionMessage(verdict.reason, rules.maxFileSizeMb), });
        }

        return { contentBase64: Buffer.from(bytes).toString("base64"), filename: file.name, placementCode, };
      });
    }

    return cms.operations.customOrders.create(
      { ...order, customerId: context.session.userId, files: uploads, }, customerCmsOptions(context)
    );
  }),
  getCatalog: publicProcedures.customOrders.getCatalog.handler(({ input, }) => cms.operations.customOrders.getCatalog(input)),
  getMine: protectedProcedures.customOrders.getMine.handler(({ context, input, }) => cms.operations.customOrders.getForCustomer(
    { customerId: context.session.userId, ...input, }, customerCmsOptions(context)
  )),
  listMine: protectedProcedures.customOrders.listMine.handler(({ context, input, }) => cms.operations.customOrders.listForCustomer(
    { customerId: context.session.userId, ...input, }, customerCmsOptions(context)
  )),
};
