import type { Payload } from "payload";

import { sql } from "@payloadcms/db-postgres";

import { DEMO_ADMIN } from "./staff";

/**
 * Refuses a database that is not a demo shop, before the first row is written. The demo adds logins, customers and
 * orders, sets the stock back and closes the whole outbox, which a real shop must never see. `NODE_ENV` alone does not
 * tell: a shell of a developer can point at the database of a real shop. An empty database and a demo shop pass.
 */
export async function refuseRealShop(payload: Payload): Promise<void> {
  const { rows: [shop] } = await payload.db.drizzle.execute<{ method: boolean; provider: boolean; staff: boolean }>(sql`
    SELECT
      EXISTS (SELECT FROM payment_methods) AS method,
      EXISTS (SELECT FROM sms_providers) AS provider,
      EXISTS (SELECT FROM staff) AND NOT EXISTS (SELECT FROM staff WHERE username = ${DEMO_ADMIN}) AS staff
  `);
  const reasons = [
    shop?.provider && "it has an SMS provider",
    shop?.method && "it has a payment method",
    shop?.staff && "its staff are not the staff of the demo",
  ].filter(Boolean);

  if (reasons.length === 0) return;

  throw new Error(
    `The demo seed wrote nothing, because this database is not a demo shop: ${reasons.join(", ")}. `
    + "Check DATABASE_URL. A real shop takes the level essential or catalog; a local shop starts again with db:reset.",
  );
}
