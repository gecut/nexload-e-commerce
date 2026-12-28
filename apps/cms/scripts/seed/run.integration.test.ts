import type { Payload } from "payload";

import assert from "node:assert/strict";
import test from "node:test";

import { sql } from "@payloadcms/db-postgres/drizzle";
import { customOrderStatuses } from "@repo/schema/custom-orders/custom-order";
import { orderStatuses } from "@repo/schema/orders/order";
import { returnStatuses } from "@repo/schema/returns/labels";

import { withEmptyShop } from "../../test/empty-shop";
import { integrationPayload } from "../../test/integration";

const DAY = 86_400_000;
/** A run of the demo writes a whole shop with its photos. */
const TIMEOUT = 240_000;

const neighbour = await integrationPayload();

/** The rows of every table. */
async function countRows(payload: Payload): Promise<Record<string, number>> {
  const { rows: tables } = await payload.db.drizzle.execute<{ name: string }>(sql`
    SELECT tablename AS name FROM pg_tables WHERE schemaname = 'public' ORDER BY tablename
  `);
  const counts: Record<string, number> = {};

  for (const { name } of tables) {
    const { rows } = await payload.db.drizzle.execute<{ count: number }>(sql`SELECT count(*)::int AS count FROM ${sql.identifier(name)}`);

    counts[name] = rows[0]?.count ?? 0;
  }

  return counts;
}

async function statusesOf(payload: Payload, table: string): Promise<string[]> {
  const { rows } = await payload.db.drizzle.execute<{ status: string }>(sql`
    SELECT DISTINCT status::text AS status FROM ${sql.identifier(table)}
  `);

  return rows.map(({ status }) => status).toSorted();
}

if (!neighbour) {
  test.skip("TEST_DATABASE_URL is not set", () => {});
} else {
  test("the seed of a real shop needs no staff, keeps what the staff changed and writes no order", { timeout: TIMEOUT, }, async () => {
    const { runSeed } = await import("./run");

    await withEmptyShop(neighbour, async (payload) => {
      await runSeed(payload, "essential");
      await payload.updateGlobal({ context: { skipRevalidate: true, }, data: { storeName: "نام تازه", }, slug: "store-settings", });
      const methods = await payload.find({ collection: "shipping-methods", limit: 1, });
      const method = methods.docs[0];

      assert.ok(method);
      await payload.update({ collection: "shipping-methods", context: { skipRevalidate: true, }, data: { price: 77_000, }, id: method.id, });
      assert.deepEqual(await runSeed(payload, "essential"), {});

      await runSeed(payload, "catalog");
      const before = await countRows(payload);
      const variants = await payload.find({ collection: "product-variants", depth: 0, limit: 1, sort: "id", });
      const variant = variants.docs[0];

      assert.ok(variant);
      await payload.update({
        collection: "product-variants",
        context: { skipRevalidate: true, },
        data: { active: false, price: variant.price + 1_000, stockQuantity: 3, },
        id: variant.id,
      });
      const summary = await runSeed(payload, "catalog");
      const stored = await payload.findByID({ collection: "product-variants", depth: 0, id: variant.id, });

      // The price follows the source; what the staff count and switch is theirs.
      assert.deepEqual(summary, { "product-variants": { created: 0, updated: 1, }, });
      assert.deepEqual([stored.price, stored.stockQuantity, stored.active], [variant.price, 3, false]);
      assert.equal((await payload.findGlobal({ slug: "store-settings", })).storeName, "نام تازه");
      assert.equal((await payload.findByID({ collection: "shipping-methods", id: method.id, })).price, 77_000);

      const after = await countRows(payload);

      for (const table of ["brands", "products", "product_variants", "articles", "media"]) assert.equal(after[table], before[table], table);
      for (const table of ["staff", "customers", "orders", "service_accounts", "discounts"]) assert.equal(after[table], 0, table);
    });
  });

  test("the demo seed refuses a shop that is not a demo, before it writes anything", { timeout: TIMEOUT, }, async () => {
    process.env.CMS_SEED_ADMIN_PASSWORD ??= "only-for-this-test";
    const { runSeed } = await import("./run");

    await withEmptyShop(neighbour, async (payload) => {
      const realShops = [
        [sql`INSERT INTO sms_providers (title, type) VALUES ('provider', 'kavenegar')`, sql`DELETE FROM sms_providers`, /SMS provider/u],
        [sql`INSERT INTO payment_methods (title, type) VALUES ('method', 'zibal')`, sql`DELETE FROM payment_methods`, /payment method/u],
        [
          sql`INSERT INTO staff (first_name, last_name, username) VALUES ('owner', 'of the shop', '+989121111111')`,
          sql`DELETE FROM staff`,
          /staff/u,
        ],
      ] as const;

      for (const [open, close, message] of realShops) {
        await payload.db.drizzle.execute(open);
        const before = await countRows(payload);

        await assert.rejects(runSeed(payload, "demo"), message);
        assert.deepEqual(await countRows(payload), before);
        await payload.db.drizzle.execute(close);
      }
    });
  });

  test("the demo shop agrees with itself, and a later run adds nothing", { timeout: TIMEOUT, }, async () => {
    process.env.CMS_SEED_ADMIN_PASSWORD ??= "only-for-this-test";
    const { runSeed } = await import("./run");
    const now = new Date();

    await withEmptyShop(neighbour, async (payload) => {
      await runSeed(payload, "demo", now);
      const first = await countRows(payload);

      assert.deepEqual(await statusesOf(payload, "orders"), [...orderStatuses].toSorted());
      assert.deepEqual(await statusesOf(payload, "order_returns"), [...returnStatuses].toSorted());
      assert.deepEqual(await statusesOf(payload, "custom_orders"), [...customOrderStatuses].toSorted());
      assert.deepEqual(await statusesOf(payload, "stock_alerts"), ["cancelled", "notified", "waiting"]);
      assert.deepEqual(await statusesOf(payload, "reviews"), ["approved", "pending", "rejected"]);
      assert.deepEqual(await statusesOf(payload, "products"), ["draft", "published", "retired"]);
      assert.deepEqual(await statusesOf(payload, "outbox_events"), ["delivered"]);

      assert.deepEqual(await runSeed(payload, "demo", now), {});
      assert.deepEqual(await countRows(payload), first);

      // Weeks later the running sale is over and the coming one has begun. The run repairs both and adds no row.
      const later = await runSeed(payload, "demo", new Date(now.getTime() + 21 * DAY));

      assert.deepEqual(Object.keys(later), ["product-variants"]);
      assert.deepEqual({ ...await countRows(payload), outbox_events: 0, }, { ...first, outbox_events: 0, });
    });
  });

  test("the check of the demo names what does not agree", { timeout: TIMEOUT, }, async () => {
    process.env.CMS_SEED_ADMIN_PASSWORD ??= "only-for-this-test";
    const { runSeed } = await import("./run");

    await withEmptyShop(neighbour, async (payload) => {
      const now = new Date();
      const breaks = [
        [sql`UPDATE orders SET final_amount = final_amount + 1 WHERE id = 1`, /the total is the subtotal/u],
        [sql`UPDATE order_items SET unit_price = unit_price + 1, line_total = line_total + quantity, pricing_snapshot_effective_unit_price = unit_price + 1 WHERE id = 1`, /the price of line/u],
        [sql`UPDATE orders SET customer_snapshot_phone = '+989120000000' WHERE id = 2`, /does not keep its buyer/u],
        [sql`UPDATE order_items SET product_snapshot_sku = 'other' WHERE id = 2`, /does not keep the product/u],
        [sql`DELETE FROM payment_settlements WHERE id = 1`, /is booked once/u],
        [sql`DELETE FROM order_events WHERE order_id = 1 AND type = 'paid'`, /one paid event/u],
        [sql`UPDATE products SET rating_sum = rating_sum + 1 WHERE review_count > 0`, /approved reviews/u],
        [sql`UPDATE order_returns SET decided_at = created_at - interval '1 day' WHERE status = 'closed'`, /the answers and dates/u],
        [sql`UPDATE custom_orders SET adjustment_total = adjustment_total + 1 WHERE id = 1`, /its changes/u],
      ] as const;

      await runSeed(payload, "demo", now);
      for (const [change, message] of breaks) {
        await payload.db.drizzle.execute(change);
        await assert.rejects(runSeed(payload, "demo", now), message);
      }
    });
  });
}
