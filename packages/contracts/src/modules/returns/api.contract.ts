import { oc } from "@orpc/contract";
import { orderEntity, orderReturnBounds } from "@repo/schema";
import * as z from "zod";

import { jsonText } from "../../shared/lib/index";
import { orderReturnSchema, returnOptionsSchema, returnRequestInputSchema } from "./projection.schema";

export const returnsApiContract = {
  /**
   * `multipart/form-data`: the request as JSON text, and the photos as `photos[0]` to `photos[2]`. The declared type of
   * a file proves nothing, so the API checks the content.
   */
  create: oc.route({ method: "POST", path: "/orders/{orderId}/returns", })
    .errors({
      CONFLICT: { message: "این درخواست دیگر ممکن نیست. صفحه را دوباره باز کنید.", status: 409, },
    })
    .input(z.object({
      orderId: orderEntity.idSchema,
      // An empty array does not travel in a multipart body.
      photos: z.array(z.file().min(1)
        .max(orderReturnBounds.photoBytes)).max(orderReturnBounds.photos)
        .default([]),
      request: jsonText(returnRequestInputSchema),
    }))
    .output(orderReturnSchema),
  options: oc.route({ method: "GET", path: "/orders/{orderId}/returns/options", })
    .input(z.object({ orderId: orderEntity.idSchema, }))
    .output(returnOptionsSchema),
};
