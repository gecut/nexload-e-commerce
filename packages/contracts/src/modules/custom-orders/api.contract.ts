import { oc } from "@orpc/contract";
import { customOrderEntity } from "@repo/schema/custom-orders/custom-order";
import { z } from "zod";

import { emptyInputSchema, pageInputSchema } from "../../shared/lib/index";
import {
  createCustomOrderInputSchema,
  customOrderCatalogSchema,
  customOrderConflictSchema,
  customOrderDetailSchema,
  customOrderSummarySchema
} from "./custom-order.schema";

/**
 * JSON text decoded and checked against `schema`. A multipart body carries every value as text and drops empty
 * arrays, so the order travels as one JSON field beside its files.
 */
function jsonText<T extends z.core.$ZodType> (schema: T) {
  return z.codec(
    z.string(), schema, {
      decode: (text, ctx) => {
        try {
          // The parsed value is checked against `schema` next, so the cast claims nothing unchecked.
          return JSON.parse(text) as z.input<T>;
        } catch {
          // Bad JSON text is an input issue, not a server failure.
          ctx.issues.push({
            code: "invalid_format",
            format: "json",
            input: text,
            message: "داده سفارش معتبر نیست.",
          });

          return z.NEVER;
        }
      },
      encode: (value) => JSON.stringify(value),
    }
  );
}

/**
 * The create request: the order as JSON text, and one artwork file per selected placement keyed by placement code.
 * A request with files is `multipart/form-data` (`order`, `files[<placement code>]`); a plain-hat order may be JSON.
 */
const createCustomOrderRequestSchema = z.object({
  files: z.record(
    z.string().min(1)
      .max(64), z.file()
  ).default({}),
  order: jsonText(createCustomOrderInputSchema),
});

export const customOrdersApiContract = {
  create: oc.route({ method: "POST", path: "/custom-orders", })
    .errors({
      CONFLICT: {
        data: customOrderConflictSchema,
        message: "قیمت سفارش تغییر کرده است. پیش‌فاکتور تازه را بررسی کنید.",
      },
    })
    .input(createCustomOrderRequestSchema)
    .output(customOrderSummarySchema),
  getCatalog: oc.route({ method: "GET", path: "/custom-orders/catalog", })
    .input(emptyInputSchema)
    .output(customOrderCatalogSchema),
  getMine: oc.route({ method: "GET", path: "/custom-orders/{customOrderId}", })
    .input(z.object({ customOrderId: customOrderEntity.idSchema, }))
    .output(customOrderDetailSchema),
  listMine: oc.route({ method: "GET", path: "/custom-orders", })
    .input(pageInputSchema)
    .output(z.object({
      items: z.array(customOrderSummarySchema),
      page: z.number().int()
        .positive(),
      totalItems: z.number().int()
        .nonnegative(),
      totalPages: z.number().int()
        .nonnegative(),
    })),
};
