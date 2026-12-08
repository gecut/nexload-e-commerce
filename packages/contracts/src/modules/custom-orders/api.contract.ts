import { oc } from "@orpc/contract";
import { customOrderEntity } from "@repo/schema/custom-orders/custom-order";
import { z } from "zod";

import { emptyInputSchema, pageInputSchema } from "../../shared/lib/index";
import {
  createCustomOrderInputSchema,
  customOrderCatalogSchema,
  customOrderDetailSchema,
  customOrderSummarySchema
} from "./custom-order.schema";

export const customOrdersApiContract = {
  create: oc.route({ method: "POST", path: "/custom-orders", })
    .input(createCustomOrderInputSchema)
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
