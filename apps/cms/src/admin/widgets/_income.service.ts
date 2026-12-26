import type { PayloadRequest } from "payload";

import { sql } from "@payloadcms/db-postgres/drizzle";

import { readPostgres, startOfTehranDay } from "@/shared/lib";

export type Income = {
  /** The window: today, or today and the days before it. */
  days: 1 | 7 | 30;
  payments: number;
  /** In Toman. */
  received: number;
  /** In Toman. It is not subtracted from `received`. */
  returned: number;
};

type SumColumn = `${"payments" | "received" | "returned"}_${Income["days"]}`;

/** PostgreSQL sends counts and sums as text. One that is no number would hide the line of returned money. */
function toNumber(sum: string): number {
  const value = Number(sum);

  if (Number.isNaN(value)) throw new Error("INCOME_NOT_A_NUMBER");

  return value;
}

/**
 * The money that customers paid and that went back to them, in days of Tehran. SQL knows no access rule: call it only
 * for an admin.
 *
 * Received money comes from the ledger, because one payment can take several captures. `late` and `mismatch` captures
 * go back to the customer, so they are left out here, and so is their refund (`verification-incident`). Staff type
 * `transferred_at`, so every window ends with today.
 */
export async function readIncome(req: PayloadRequest, now = new Date()): Promise<Income[]> {
  const today = startOfTehranDay(now).toISOString();
  const last7Days = startOfTehranDay(now, 6).toISOString();
  const last30Days = startOfTehranDay(now, 29).toISOString();
  const tomorrow = startOfTehranDay(now, -1).toISOString();

  const [sums] = await readPostgres<Record<SumColumn, string>>(req.payload, sql`
    SELECT *
    FROM (
      SELECT
        count(*) FILTER (WHERE created_at >= ${today}) AS payments_1,
        count(*) FILTER (WHERE created_at >= ${last7Days}) AS payments_7,
        count(*) AS payments_30,
        coalesce(sum(amount) FILTER (WHERE created_at >= ${today}), 0) AS received_1,
        coalesce(sum(amount) FILTER (WHERE created_at >= ${last7Days}), 0) AS received_7,
        coalesce(sum(amount), 0) AS received_30
      FROM payment_settlements
      WHERE kind = 'paid' AND created_at >= ${last30Days} AND created_at < ${tomorrow}
    ) AS captures
    CROSS JOIN (
      SELECT
        coalesce(sum(amount) FILTER (WHERE transferred_at >= ${today}), 0) AS returned_1,
        coalesce(sum(amount) FILTER (WHERE transferred_at >= ${last7Days}), 0) AS returned_7,
        coalesce(sum(amount), 0) AS returned_30
      FROM order_refunds
      WHERE status = 'paid'
        -- A refund without a cause counts, and with <> it would not.
        AND cause IS DISTINCT FROM 'verification-incident'
        AND transferred_at >= ${last30Days} AND transferred_at < ${tomorrow}
    ) AS refunds
  `);

  if (!sums) throw new Error("INCOME_NOT_READ");

  return ([1, 7, 30] as const).map((days) => ({
    days,
    payments: toNumber(sums[`payments_${days}`]),
    received: toNumber(sums[`received_${days}`]),
    returned: toNumber(sums[`returned_${days}`]),
  }));
}
