import type { PayloadRequest } from "payload";

import { sql } from "@payloadcms/db-postgres";

import { postgresTransaction } from "@/shared/lib";

export type LockedCustomer = {
  passwordFailedAttempts: number;
  passwordHash: string | null;
  passwordLockUntil: Date | null;
  phone: string;
  sessionVersion: number;
};

/**
 * Locks the row of a customer for the rest of the transaction and reads what decides about the sign-in; null when
 * there is no such customer. Calls for one customer then run one after the other.
 */
export async function lockCustomer(req: PayloadRequest, customerId: number): Promise<LockedCustomer | null> {
  const { rows } = await postgresTransaction(req).execute<{
    password_failed_attempts: number | string | null;
    password_hash: string | null;
    password_lock_until: Date | string | null;
    phone: string;
    session_version: number | string;
  }>(sql`
    SELECT phone, session_version, password_hash, password_failed_attempts, password_lock_until
    FROM customers
    WHERE id = ${customerId}
    FOR UPDATE
  `);
  const row = rows[0];

  if (!row) return null;

  return {
    passwordFailedAttempts: Number(row.password_failed_attempts ?? 0),
    passwordHash: row.password_hash,
    passwordLockUntil: row.password_lock_until === null ? null : new Date(row.password_lock_until),
    phone: row.phone,
    sessionVersion: Number(row.session_version),
  };
}
