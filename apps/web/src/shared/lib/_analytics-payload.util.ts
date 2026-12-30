import { match } from "ts-pattern";
// zod/mini: this file is in the first load of every page, and the whole of zod is 31 KB of it.
import * as z from "zod/mini";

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
  data: z.optional(z.object({
    amount: z.optional(z.number()),
    itemCount: z.optional(z.number()),
    productId: z.optional(z.number()),
    quantity: z.optional(z.number()),
  })),
  hostname: z.optional(z.string()),
  language: z.optional(z.string()),
  name: z.optional(z.enum(["add-to-cart", "begin-checkout", "purchase", "view-product"] satisfies AnalyticsEvent["name"][])),
  referrer: z._default(z.string(), ""),
  screen: z.optional(z.string()),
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
