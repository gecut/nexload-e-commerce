import { customerEntity, productEntity } from "@repo/schema";
import * as z from "zod";

import { type CMSOperationsTree, operation } from "@nexload-sdk/payload-operations/contract";

import { commerceOperationErrors } from "../../shared/lib/index";
import { productCardSchema } from "../catalog/index";
import { wishedProductsSchema } from "./projection.schema";

export const wishlistCmsContract = {
  /** Adding a product that is on the list already changes nothing. */
  add: operation({
    errors: commerceOperationErrors,
    input: z.object({
      customerId: customerEntity.idSchema,
      productId: productEntity.idSchema,
    }),
    output: wishedProductsSchema,
  }),
  list: operation({
    errors: commerceOperationErrors,
    input: z.object({ customerId: customerEntity.idSchema, }),
    output: z.array(productCardSchema),
  }),
  /** Removing a product that is not on the list is not an error. */
  remove: operation({
    errors: commerceOperationErrors,
    input: z.object({
      customerId: customerEntity.idSchema,
      productId: productEntity.idSchema,
    }),
    output: wishedProductsSchema,
  }),
} as const satisfies CMSOperationsTree;
