import { oc } from "@orpc/contract";
import { cartItemEntity, discountEntity, productVariantEntity } from "@repo/schema";
import * as z from "zod";

import { emptyInputSchema } from "../../shared/lib/index";
import { cartProjectionSchema, cartQuoteSchema } from "./projection.schema";

export const cartsApiContract = {
  clear: oc.route({ method: "DELETE", path: "/cart", })
    .input(emptyInputSchema)
    .output(cartProjectionSchema),
  get: oc.route({ method: "GET", path: "/cart", })
    .input(emptyInputSchema)
    .output(cartProjectionSchema),
  quote: oc.route({ method: "POST", path: "/cart/quote", })
    .input(z.object({ discountCode: discountEntity.fields.code.schema.optional(), }))
    .output(cartQuoteSchema),
  removeItem: oc.route({ method: "DELETE", path: "/cart/items/{itemId}", })
    .input(z.object({ itemId: cartItemEntity.idSchema, }))
    .output(cartProjectionSchema),
  setItem: oc.route({ method: "PUT", path: "/cart/items/{variantId}", })
    .input(z.object({
      quantity: cartItemEntity.fields.quantity.schema,
      variantId: productVariantEntity.idSchema,
    }))
    .output(cartProjectionSchema),
};
