import type {
  CollectionAfterChangeHook,
  CollectionBeforeChangeHook,
  Field,
  NumberFieldSingleValidation,
  PayloadRequest,
} from "payload";

import { sql } from "@payloadcms/db-postgres";
import { commitTransaction, initTransaction, killTransaction } from "payload";
import { number } from "payload/shared";

import type { Customer } from "../../generated/payload-types";

import { postgresTransaction } from "../../shared/lib/postgres-transaction.service";

type CustomerStatus = NonNullable<Customer["status"]>;

/** A customer that leaves `active` loses every session. */
export function leavesActiveStatus(previous: CustomerStatus, next: CustomerStatus): boolean {
  return previous === "active" && next !== "active";
}

/** Ends every session of the customer in one statement; returns the new session version. */
export async function bumpSessionVersion(
  req: PayloadRequest,
  customerId: number,
): Promise<number> {
  const started = await initTransaction(req);

  try {
    const result = await postgresTransaction(req).execute<{ session_version: number | string }>(sql`
      UPDATE customers
      SET session_version = session_version + 1, updated_at = now()
      WHERE id = ${customerId}
      RETURNING session_version
    `);
    const row = result.rows[0];

    if (!row) throw new Error("CUSTOMER_NOT_FOUND");
    if (started) await commitTransaction(req);

    return Number(row.session_version);
  } catch (error) {
    if (started) await killTransaction(req);
    throw error;
  }
}

/**
 * Keeps every Payload update from writing `session_version`. On update Payload copies
 * missing fields from an unlocked read of the row, so a write of that copy could undo
 * a bump that committed in between. Only SQL increments change the column.
 */
export const omitSessionVersionOnUpdate: CollectionBeforeChangeHook<Customer> = ({
  data,
  operation,
}) => {
  if (operation === "update") delete data.sessionVersion;

  return data;
};

/** Accepts the column left out of an update by `omitSessionVersionOnUpdate`. */
const validateSessionVersion: NumberFieldSingleValidation = (value, options) =>
  options.operation === "update" && value === undefined ? true : number(value, options);

/**
 * Gives the compiled `sessionVersion` field the update-aware validation. Applied after
 * `payloadFields(...)`: the entity stays framework-independent and cannot carry a Payload `validate`.
 */
export function withSessionVersionValidation(fields: Field[]): Field[] {
  return fields.map((field) =>
    field.type === "number" && field.name === "sessionVersion" && !field.hasMany
      ? { ...field, validate: validateSessionVersion }
      : field,
  );
}

/** Ends every session in the same transaction when the customer leaves `active`. */
export const bumpSessionVersionOnLeavingActive: CollectionAfterChangeHook<Customer> = async ({
  doc,
  operation,
  previousDoc,
  req,
}) => {
  if (operation !== "update") return doc;

  if (!leavesActiveStatus(previousDoc.status ?? "active", doc.status ?? "active")) return doc;

  return { ...doc, sessionVersion: await bumpSessionVersion(req, doc.id) };
};
