import type { CollectionAfterReadHook, CollectionBeforeOperationHook } from "payload";

import { orderEntity } from "@repo/schema/orders/order";

import type { TaxSnapshot } from "../checkout/tax-policy";

/**
 * `taxSnapshot` is nullable, but Payload stores a group as flat columns and cannot take or return null
 * for one: `pricesIncludeTax` defaults to false, so an order without a snapshot reads as
 * `{ rateBasisPoints: null, pricesIncludeTax: false }`, and a null group crashes the field hooks.
 * These two hooks keep the null contract at the collection edge.
 */
const emptyStoredSnapshot = { pricesIncludeTax: false, rateBasisPoints: null, } as const;

/** A stored snapshot that does not parse as the group, such as the empty one without a rate, is no snapshot. */
export function readTaxSnapshot (value: unknown): TaxSnapshot | null {
  const parsed = orderEntity.fields.taxSnapshot.schema.safeParse(value);

  return parsed.success ? parsed.data : null;
}

export const readTaxSnapshotAsNull: CollectionAfterReadHook = ({ doc, }) => {
  if ("taxSnapshot" in doc) doc.taxSnapshot = readTaxSnapshot(doc.taxSnapshot);

  return doc;
};

export const writeNullTaxSnapshot: CollectionBeforeOperationHook = ({ args, }) => {
  const data: unknown = "data" in args ? args.data : undefined;

  if (typeof data === "object" && data !== null && "taxSnapshot" in data && data.taxSnapshot === null) {
    return { ...args, data: { ...data, taxSnapshot: emptyStoredSnapshot, }, };
  }

  return args;
};
