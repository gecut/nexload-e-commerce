import { oc } from "@orpc/contract";
import { productEntity } from "@repo/schema";
import * as z from "zod";

import { emptyInputSchema } from "../../shared/lib/index";
import { productCardSchema } from "../catalog/index";
import { wishedProductsSchema } from "./projection.schema";

export const wishlistApiContract = {
  add: oc.route({ method: "PUT", path: "/wishlist/{productId}", })
    .input(z.object({ productId: productEntity.idSchema, }))
    .output(wishedProductsSchema),
  list: oc.route({ method: "GET", path: "/wishlist", })
    .input(emptyInputSchema)
    .output(z.array(productCardSchema)),
  remove: oc.route({ method: "DELETE", path: "/wishlist/{productId}", })
    .input(z.object({ productId: productEntity.idSchema, }))
    .output(wishedProductsSchema),
};
