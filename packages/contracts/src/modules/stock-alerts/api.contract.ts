import { oc } from "@orpc/contract";
import { productVariantEntity } from "@repo/schema";
import * as z from "zod";

import { emptyInputSchema } from "../../shared/lib/index";
import { stockAlertConflictSchema, stockAlertListSchema } from "./projection.schema";

export const stockAlertsApiContract = {
  create: oc.route({ method: "POST", path: "/stock-alerts", })
    .errors({
      CONFLICT: { data: stockAlertConflictSchema, message: "این درخواست ثبت نشد.", status: 409, },
    })
    .input(z.object({ variantId: productVariantEntity.idSchema, }))
    .output(stockAlertListSchema),
  list: oc.route({ method: "GET", path: "/stock-alerts", })
    .input(emptyInputSchema)
    .output(stockAlertListSchema),
  remove: oc.route({ method: "DELETE", path: "/stock-alerts/{variantId}", })
    .input(z.object({ variantId: productVariantEntity.idSchema, }))
    .output(stockAlertListSchema),
};
