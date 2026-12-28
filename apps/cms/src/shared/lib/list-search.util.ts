import type { Where } from "payload";

import { toEnglishDigits } from "@nexload-sdk/persian/digits";
import { stripInvisible } from "@nexload-sdk/persian/text";

export type SearchableCollection = "custom-orders" | "customers" | "inquiries" | "order-returns" | "orders";

const MOBILE_DIGITS = 10;
const WHOLE_MOBILE = /^(?:\+98|0098|98|0)?9\d{9}$/;
// At least three digits stay: `09` cut to `9` would match every mobile number.
const PREFIXED_MOBILE_START = /^(?:\+98|0098|0)(9\d{2,})$/;
/** What people write between the digits of a mobile number. */
const MOBILE_SIGNS = /[\s().–—-]/g;

const orderSearchFields = [
  "number",
  "customerSnapshot.phone",
  "customerSnapshot.firstName",
  "customerSnapshot.lastName",
  "trackingCode",
] as const;

/** The fields that a search looks at. */
export const listSearchFields: Record<SearchableCollection, readonly string[]> = {
  "custom-orders": orderSearchFields,
  customers: ["firstName", "lastName", "phone"],
  inquiries: ["fullName", "phone", "email", "businessName"],
  "order-returns": ["order.number", "customer.phone", "customer.firstName", "customer.lastName"],
  orders: orderSearchFields,
};

/** The ten digits of a whole mobile number in any form, or null. */
function mobileDigits(text: string): null | string {
  const compact = text.replaceAll(MOBILE_SIGNS, "");

  return WHOLE_MOBILE.test(compact) ? compact.slice(-MOBILE_DIGITS) : null;
}

/** Drops the prefix of a mobile number until none is left, so that a word that is read again stays as it is. */
function withoutMobilePrefix(word: string): string {
  const shorter = mobileDigits(word) ?? word.replace(PREFIXED_MOBILE_START, "$1");

  return shorter === word ? word : withoutMobilePrefix(shorter);
}

/**
 * The words of a typed text, with Latin digits and without the invisible direction marks that a number copied from a
 * messenger carries. A mobile number loses its prefix, because orders and customers store `+98912…` and messages keep
 * what was typed. `%`, `_` and `\` separate words: Payload's `like` does not escape them, so `%` would match every row.
 *
 * Each word gives itself when it is read again: the hook of the lists also translates what the start page has already
 * translated, and both must find the same rows.
 */
export function searchWords(text: string): string[] {
  const latin = toEnglishDigits(stripInvisible(text));
  const wholeMobile = mobileDigits(latin);

  if (wholeMobile !== null) return [wholeMobile];

  return latin
    .split(/[\s%_\\]+/)
    .filter((word) => word !== "")
    .map(withoutMobilePrefix);
}

/** The query of a typed text: every word must match at least one field. `null` when there is nothing to search. */
export function searchWhere(collection: SearchableCollection, text: string): Where | null {
  const words = searchWords(text);

  if (words.length === 0) return null;

  return {
    and: words.map((word) => ({ or: listSearchFields[collection].map((field) => ({ [field]: { like: word } })) })),
  };
}
