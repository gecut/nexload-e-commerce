import { match } from "ts-pattern";
import { z } from "zod";

import { cleanAddress, isUntrackedAddress } from "./_analytics-address.util";

/**
 * The four events of the shop. Amounts are Toman. An event never carries a name, a phone, an address, a customer id or
 * an order id.
 */
export type AnalyticsEvent =
  | { amount: number; itemCount: number; name: "begin-checkout" }
  | { amount: number; itemCount: number; name: "purchase" }
  | { amount: number; name: "add-to-cart"; productId: number | string; quantity: number }
  | { name: "view-product"; productId: number | string };

export type AnalyticsPayload = { data: Record<string, number>; name: AnalyticsEvent["name"] };

/** The name and the numbers to send, or null when a value is not a whole number: no text ever takes its place. */
export function analyticsPayload(event: AnalyticsEvent): AnalyticsPayload | null {
  const data = match(event)
    .returnType<Record<string, number>>()
    .with({ name: "view-product" }, ({ productId }) => ({ productId: Number(productId) }))
    .with({ name: "add-to-cart" }, ({ amount, productId, quantity }) => ({
      amount,
      productId: Number(productId),
      quantity,
    }))
    .with({ name: "begin-checkout" }, { name: "purchase" }, ({ amount, itemCount }) => ({ amount, itemCount }))
    .exhaustive();

  return Object.values(data).every((value) => Number.isSafeInteger(value)) ? { data, name: event.name } : null;
}

/**
 * What may leave the browser. Zod drops every other field: the page title can name an order or a search, and `id` and
 * `tag` could mark a visitor.
 */
const trackerPayloadSchema = z.object({
  data: z.object({
    amount: z.number().optional(),
    itemCount: z.number().optional(),
    productId: z.number().optional(),
    quantity: z.number().optional(),
  }).optional(),
  hostname: z.string().optional(),
  language: z.string().optional(),
  name: z.enum(["add-to-cart", "begin-checkout", "purchase", "view-product"] satisfies AnalyticsEvent["name"][]).optional(),
  referrer: z.string().default(""),
  screen: z.string().optional(),
  url: z.string(),
  website: z.string(),
});

export type TrackerPayload = z.infer<typeof trackerPayloadSchema>;

/** The last look at what the Umami script is about to send: a cleaned copy, or null to send nothing. */
export function cleanTrackerPayload(type: string, payload: unknown, shopOrigin: string): null | TrackerPayload {
  const parsed = trackerPayloadSchema.safeParse(payload);

  if (type !== "event" || !parsed.success || isUntrackedAddress(parsed.data.url, shopOrigin)) return null;

  return {
    ...parsed.data,
    referrer: cleanAddress(parsed.data.referrer, shopOrigin),
    url: cleanAddress(parsed.data.url, shopOrigin),
  };
}
