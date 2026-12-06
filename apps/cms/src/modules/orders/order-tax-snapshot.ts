import type { CollectionBeforeOperationHook } from "payload";
import type { z } from "zod";

import { orderEntity } from "@repo/schema/orders/order";

/** The order's `taxSnapshot` group. The group is nullable, which its inferred type does not show. */
export type TaxSnapshot = NonNullable<z.output<typeof orderEntity.fields.taxSnapshot.schema>>;

/**
 * `taxSnapshot` is nullable, but Payload stores a group as flat columns and cannot take or return null
 * for one: `pricesIncludeTax` defaults to false, so an order without a snapshot reads as
 * `{ rateBasisPoints: null, pricesIncludeTax: false }`, and a null group crashes the field hooks and the
 * admin form. Documents keep that empty group; `writeNullTaxSnapshot` maps a written null to it, and
 * `readTaxSnapshot` turns it back into null where the domain or a projection reads the snapshot.
 */
const emptyStoredSnapshot = { pricesIncludeTax: false, rateBasisPoints: null, } as const;

/** A stored snapshot that does not parse as the group, such as the empty one without a rate, is no snapshot. */
export function readTaxSnapshot (value: unknown): TaxSnapshot | null {
  const parsed = orderEntity.fields.taxSnapshot.schema.safeParse(value);

  return parsed.success ? parsed.data : null;
}

export const writeNullTaxSnapshot: CollectionBeforeOperationHook = ({ args, }) => {
  const data: unknown = "data" in args ? args.data : undefined;

  if (typeof data === "object" && data !== null && "taxSnapshot" in data && data.taxSnapshot === null) {
    return { ...args, data: { ...data, taxSnapshot: emptyStoredSnapshot, }, };
  }

  return args;
};
