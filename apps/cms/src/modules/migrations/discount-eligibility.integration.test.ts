import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test from "node:test";

import { drizzle } from "@payloadcms/db-postgres/drizzle/node-postgres";
import { Client } from "pg";

import { up as baselineUp } from "../../migrations/20260727_144727_commerce_baseline";
import { up as hardeningUp } from "../../migrations/20260822_153941_commerce_hardening";
import { up as tierPricingUp } from "../../migrations/20260822_164423_tier_pricing";
import { up as discountEligibilityUp } from "../../migrations/20260822_180000_discount_eligibility";

// eslint-disable-next-line turbo/no-undeclared-env-vars
const databaseUrl = process.env.TEST_DATABASE_URL;

test("discount eligibility migrates fresh baseline and preserves legacy activation", {
  skip: databaseUrl ? false : "TEST_DATABASE_URL is not configured",
}, async () => {
  assert.ok(databaseUrl);
  const sourceUrl = new URL(databaseUrl);
  const maintenanceUrl = new URL(sourceUrl);
  maintenanceUrl.pathname = "/postgres";
  const databaseName = `nexload_discount_${randomUUID().replaceAll("-", "")}`;
  const admin = new Client({ connectionString: maintenanceUrl.toString(), });
  await admin.connect();
  let created = false;
  try {
    await admin.query(`CREATE DATABASE "${databaseName}"`);
    created = true;
    const testUrl = new URL(sourceUrl);
    testUrl.pathname = `/${databaseName}`;
    const client = new Client({ connectionString: testUrl.toString(), });
    await client.connect();
    try {
      const db = drizzle(client);
      await baselineUp({ db, } as never);
      await hardeningUp({ db, } as never);
      await tierPricingUp({ db, } as never);
      await client.query(`
        INSERT INTO discounts (
          code, kind, basis_points, min_subtotal, starts_at, ends_at, active
        ) VALUES ('legacy-active', 'percentage', 1000, 0, now(), now() + interval '1 day', true)
      `);
      await client.query("SET session_replication_role = replica");
      try {
        await client.query(`
          INSERT INTO orders (
            customer_id, number, idempotency_key, payment_deadline, subtotal,
            shipping_amount, discount_amount, final_amount,
            customer_snapshot_first_name, customer_snapshot_last_name, customer_snapshot_phone,
            shipping_address_snapshot_recipient_first_name,
            shipping_address_snapshot_recipient_last_name,
            shipping_address_snapshot_recipient_phone,
            shipping_address_snapshot_province, shipping_address_snapshot_city,
            shipping_address_snapshot_postal_code, shipping_address_snapshot_address_line,
            shipping_address_snapshot_plaque, shipping_method_snapshot_code,
            shipping_method_snapshot_delivery_estimate, shipping_method_snapshot_price,
            shipping_method_snapshot_title, discount_snapshot
          ) VALUES (
            999999, 'LEGACY-1', 'legacy-idempotency', now(), 1000, 0, 100, 900,
            'Legacy', 'Customer', '+989120000000', 'Legacy', 'Customer', '+989120000000',
            'تهران', 'تهران', '1234567890', 'خیابان تست', '۱', 'legacy', 'یک روز', 0,
            'ارسال', '{"amount":100,"code":"legacy","kind":"percentage","value":1000}'::jsonb
          )
        `);
      } finally {
        await client.query("SET session_replication_role = origin");
      }
      await discountEligibilityUp({ db, } as never);
      const legacy = await client.query<{ active: boolean, scope: string }>(
        "SELECT active, scope::text FROM discounts WHERE code = 'legacy-active'",
      );
      assert.deepEqual(legacy.rows, [{ active: true, scope: "all", }]);
      const defaults = await client.query<{ active: string }>(`
        SELECT column_default AS active
        FROM information_schema.columns
        WHERE table_name = 'discounts' AND column_name = 'active'
      `);
      assert.match(defaults.rows[0]?.active ?? "", /false/);
      const snapshot = await client.query<{ discount_snapshot: Record<string, unknown> }>(
        "SELECT discount_snapshot FROM orders WHERE number = 'LEGACY-1'",
      );
      assert.deepEqual(snapshot.rows[0]?.discount_snapshot, {
        amount: 100,
        code: "legacy",
        eligibleSubtotal: 1000,
        kind: "percentage",
        scope: "all",
        value: 1000,
      });
    } finally {
      await client.end();
    }
  } finally {
    if (created) await admin.query(`DROP DATABASE "${databaseName}"`);
    await admin.end();
  }
});
