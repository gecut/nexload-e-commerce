import { productVariantEntity } from "@repo/schema";
import * as z from "zod";

/** The variants the customer waits for. Every operation answers the whole list, so the page never guesses it. */
export const stockAlertListSchema = z.object({ variantIds: z.array(productVariantEntity.idSchema), });

/**
 * Why an alert was not saved: the variant can be bought now, the customer has the most alerts allowed, or the shop
 * cannot send the message.
 */
export const stockAlertConflictSchema = z.object({ reason: z.enum(["in-stock", "too-many", "not-offered"]), });
