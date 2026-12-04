import type { CollectionBeforeChangeHook, PayloadRequest } from "payload";

import { sql } from "@payloadcms/db-postgres";
import { commitTransaction, initTransaction, killTransaction } from "payload";

import type { Customer } from "../../generated/payload-types";

import { postgresTransaction } from "../../lib/postgres-transaction";

type CustomerStatus = "active" | "disabled" | "locked";

/** Returns the next session version: a customer that leaves `active` loses every session. */
export function sessionVersionAfterChange(
  previous: { sessionVersion: number; status: CustomerStatus },
  next: { status: CustomerStatus },
): number {
  const leavesActive = previous.status === "active" && next.status !== "active";

  return leavesActive ? previous.sessionVersion + 1 : previous.sessionVersion;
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

export const applySessionVersionOnStatusChange: CollectionBeforeChangeHook<Customer> = ({
  data,
  operation,
  originalDoc,
}) => {
  if (operation !== "update" || !originalDoc) return data;

  const sessionVersion = sessionVersionAfterChange(
    { sessionVersion: originalDoc.sessionVersion, status: originalDoc.status ?? "active" },
    { status: data.status ?? originalDoc.status ?? "active" },
  );

  if (sessionVersion !== originalDoc.sessionVersion) data.sessionVersion = sessionVersion;

  return data;
};
