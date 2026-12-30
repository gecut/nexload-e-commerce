import { productEntity } from "@repo/schema";
import { z } from "zod";

/** Every product on the list of the customer. A change answers the whole list, so the page never guesses it. */
export const wishedProductsSchema = z.object({ productIds: z.array(productEntity.idSchema), });
