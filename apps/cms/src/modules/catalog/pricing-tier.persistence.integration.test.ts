import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test from "node:test";

import { drizzle } from "@payloadcms/db-postgres/drizzle/node-postgres";
import { quoteProductPricing } from "@repo/schema";
import { Client } from "pg";

import { lockProductsForPricing } from "../../lib/postgres-transaction";

import type { PayloadRequest } from "payload";

// eslint-disable-next-line turbo/no-undeclared-env-vars
const databaseUrl = process.env.TEST_DATABASE_URL;

function transactionRequest(client: Client, transactionID: string): PayloadRequest {
  return {
    payload: { db: { sessions: { [transactionID]: { db: drizzle(client), }, }, }, },
    transactionID,
  } as unknown as PayloadRequest;
}

async function waitUntilBlocked(observer: Client, pid: number): Promise<void> {
  for (let attempt = 0; attempt < 100; attempt += 1) {
    const result = await observer.query<{ blocked: boolean }>(
      "SELECT cardinality(pg_blocking_pids($1)) > 0 AS blocked",
      [pid],
    );
    if (result.rows[0]?.blocked) return;
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
  throw new Error("POSTGRES_LOCK_WAS_NOT_OBSERVED");
}

async function createProductFixture(client: Client) {
  const unique = randomUUID();
  const product = await client.query<{ id: number }>(`
    INSERT INTO products (title, slug, status)
    VALUES ($1, $2, 'draft') RETURNING id
  `, [`Phase 1 ${unique}`, `phase-1-${unique}`]);
  const productId = product.rows[0]?.id;
  assert.ok(productId);
  const variant = await client.query<{ id: number }>(`
    INSERT INTO product_variants (product_id, sku, title, price, stock_quantity, active)
    VALUES ($1, $2, 'Default', 100, 100, true) RETURNING id
  `, [productId, `PHASE1-${unique}`]);
  const variantId = variant.rows[0]?.id;
  assert.ok(variantId);
  return { productId, variantId, };
}

test("overlapping active tiers serialize and only one commits", {
  skip: databaseUrl ? false : "TEST_DATABASE_URL is not configured",
}, async () => {
  assert.ok(databaseUrl);
  const observer = new Client({ connectionString: databaseUrl, });
  const first = new Client({ connectionString: databaseUrl, });
  const second = new Client({ connectionString: databaseUrl, });
  await Promise.all([observer.connect(), first.connect(), second.connect()]);
  try {
    const { productId, variantId, } = await createProductFixture(observer);
    const tiers = await observer.query<{ id: number }>(`
      INSERT INTO pricing_tiers (product_id, minimum_quantity, maximum_quantity, active)
      VALUES ($1, 10, 20, false), ($1, 15, 25, false)
      RETURNING id
    `, [productId]);
    const firstTierId = tiers.rows[0]?.id;
    const secondTierId = tiers.rows[1]?.id;
    assert.ok(firstTierId && secondTierId);
    await observer.query(`
      INSERT INTO pricing_tier_prices (pricing_tier_id, variant_id, unit_price)
      VALUES ($1, $3, 90), ($2, $3, 80)
    `, [firstTierId, secondTierId, variantId]);

    await first.query("BEGIN");
    await first.query("UPDATE pricing_tiers SET active = true WHERE id = $1", [firstTierId]);
    await second.query("BEGIN");
    const secondPid = await second.query<{ pid: number }>("SELECT pg_backend_pid() AS pid");
    const competingActivation = second.query(
      "UPDATE pricing_tiers SET active = true WHERE id = $1",
      [secondTierId],
    );
    assert.ok(secondPid.rows[0]?.pid);
    await waitUntilBlocked(observer, secondPid.rows[0].pid);
    await first.query("COMMIT");
    await assert.rejects(competingActivation, /active pricing tier ranges overlap/);
    await second.query("ROLLBACK");

    const active = await observer.query<{ id: number }>(
      "SELECT id FROM pricing_tiers WHERE product_id = $1 AND active",
      [productId],
    );
    assert.deepEqual(active.rows.map(({ id, }) => id), [firstTierId]);
  } finally {
    await Promise.allSettled([first.query("ROLLBACK"), second.query("ROLLBACK")]);
    await Promise.all([observer.end(), first.end(), second.end()]);
  }
});

test("database rejects incomplete tier and variant activation", {
  skip: databaseUrl ? false : "TEST_DATABASE_URL is not configured",
}, async () => {
  assert.ok(databaseUrl);
  const client = new Client({ connectionString: databaseUrl, });
  await client.connect();
  try {
    const { productId, variantId, } = await createProductFixture(client);
    const tier = await client.query<{ id: number }>(`
      INSERT INTO pricing_tiers (product_id, minimum_quantity, active)
      VALUES ($1, 2, false) RETURNING id
    `, [productId]);
    const tierId = tier.rows[0]?.id;
    assert.ok(tierId);
    await assert.rejects(
      client.query("UPDATE pricing_tiers SET active = true WHERE id = $1", [tierId]),
      /active pricing tier is missing variant prices/,
    );
    await client.query(`
      INSERT INTO pricing_tier_prices (pricing_tier_id, variant_id, unit_price)
      VALUES ($1, $2, 90)
    `, [tierId, variantId]);
    await client.query("UPDATE pricing_tiers SET active = true WHERE id = $1", [tierId]);
    const newVariant = await client.query<{ id: number }>(`
      INSERT INTO product_variants (product_id, sku, title, price, stock_quantity, active)
      VALUES ($1, $2, 'Second', 120, 100, false) RETURNING id
    `, [productId, `PHASE1-${randomUUID()}`]);
    await assert.rejects(
      client.query("UPDATE product_variants SET active = true WHERE id = $1", [newVariant.rows[0]?.id]),
      /active variant is missing tier prices/,
    );
  } finally {
    await client.end();
  }
});

test("tier activation and price deletion cannot leave an incomplete active tier", {
  skip: databaseUrl ? false : "TEST_DATABASE_URL is not configured",
}, async () => {
  assert.ok(databaseUrl);
  const observer = new Client({ connectionString: databaseUrl, });
  const activator = new Client({ connectionString: databaseUrl, });
  const remover = new Client({ connectionString: databaseUrl, });
  await Promise.all([observer.connect(), activator.connect(), remover.connect()]);
  try {
    for (const activationFirst of [true, false]) {
      const { productId, variantId, } = await createProductFixture(observer);
      const tier = await observer.query<{ id: number }>(`
        INSERT INTO pricing_tiers (product_id, minimum_quantity, active)
        VALUES ($1, 2, false) RETURNING id
      `, [productId]);
      const tierId = tier.rows[0]?.id;
      assert.ok(tierId);
      const price = await observer.query<{ id: number }>(`
        INSERT INTO pricing_tier_prices (pricing_tier_id, variant_id, unit_price)
        VALUES ($1, $2, 90) RETURNING id
      `, [tierId, variantId]);
      const priceId = price.rows[0]?.id;
      assert.ok(priceId);

      await activator.query("BEGIN");
      await remover.query("BEGIN");
      if (activationFirst) {
        await activator.query("UPDATE pricing_tiers SET active = true WHERE id = $1", [tierId]);
        const removerPid = await remover.query<{ pid: number }>("SELECT pg_backend_pid() AS pid");
        const deletion = remover.query("DELETE FROM pricing_tier_prices WHERE id = $1", [priceId]);
        assert.ok(removerPid.rows[0]?.pid);
        await waitUntilBlocked(observer, removerPid.rows[0].pid);
        await activator.query("COMMIT");
        await assert.rejects(deletion, /cannot remove a required active tier price/);
        await remover.query("ROLLBACK");
      } else {
        await remover.query("DELETE FROM pricing_tier_prices WHERE id = $1", [priceId]);
        const activatorPid = await activator.query<{ pid: number }>("SELECT pg_backend_pid() AS pid");
        const activation = activator.query(
          "UPDATE pricing_tiers SET active = true WHERE id = $1",
          [tierId],
        );
        assert.ok(activatorPid.rows[0]?.pid);
        await waitUntilBlocked(observer, activatorPid.rows[0].pid);
        await remover.query("COMMIT");
        await assert.rejects(activation, /active pricing tier is missing variant prices/);
        await activator.query("ROLLBACK");
      }
      const invariant = await observer.query<{ active: boolean, price_count: string }>(`
        SELECT tier.active, count(price.id)::text AS price_count
        FROM pricing_tiers tier
        LEFT JOIN pricing_tier_prices price ON price.pricing_tier_id = tier.id
        WHERE tier.id = $1
        GROUP BY tier.id
      `, [tierId]);
      assert.equal(
        invariant.rows[0]?.active === true && Number(invariant.rows[0]?.price_count) === 0,
        false,
      );
    }
  } finally {
    await Promise.allSettled([activator.query("ROLLBACK"), remover.query("ROLLBACK")]);
    await Promise.all([observer.end(), activator.end(), remover.end()]);
  }
});

test("variant activation and price deletion serialize, and priced parents cannot change", {
  skip: databaseUrl ? false : "TEST_DATABASE_URL is not configured",
}, async () => {
  assert.ok(databaseUrl);
  const observer = new Client({ connectionString: databaseUrl, });
  const activator = new Client({ connectionString: databaseUrl, });
  const remover = new Client({ connectionString: databaseUrl, });
  await Promise.all([observer.connect(), activator.connect(), remover.connect()]);
  try {
    const { productId, variantId: activeVariantId, } = await createProductFixture(observer);
    const other = await createProductFixture(observer);
    const inactiveVariant = await observer.query<{ id: number }>(`
      INSERT INTO product_variants (product_id, sku, title, price, stock_quantity, active)
      VALUES ($1, $2, 'Inactive', 120, 100, false) RETURNING id
    `, [productId, `PHASE1-INACTIVE-${randomUUID()}`]);
    const variantId = inactiveVariant.rows[0]?.id;
    assert.ok(variantId);
    const tier = await observer.query<{ id: number }>(`
      INSERT INTO pricing_tiers (product_id, minimum_quantity, active)
      VALUES ($1, 2, false) RETURNING id
    `, [productId]);
    const tierId = tier.rows[0]?.id;
    assert.ok(tierId);
    const price = await observer.query<{ id: number }>(`
      INSERT INTO pricing_tier_prices (pricing_tier_id, variant_id, unit_price)
      VALUES ($1, $2, 90), ($1, $3, 95) RETURNING id, variant_id
    `, [tierId, variantId, activeVariantId]);
    const priceId = price.rows.find((row) => (
      (row as { variant_id?: number }).variant_id === variantId
    ))?.id;
    assert.ok(priceId);
    await observer.query("UPDATE pricing_tiers SET active = true WHERE id = $1", [tierId]);

    await activator.query("BEGIN");
    await activator.query("UPDATE product_variants SET active = true WHERE id = $1", [variantId]);
    await remover.query("BEGIN");
    const removerPid = await remover.query<{ pid: number }>("SELECT pg_backend_pid() AS pid");
    const deletion = remover.query("DELETE FROM pricing_tier_prices WHERE id = $1", [priceId]);
    assert.ok(removerPid.rows[0]?.pid);
    await waitUntilBlocked(observer, removerPid.rows[0].pid);
    await activator.query("COMMIT");
    await assert.rejects(deletion, /cannot remove a required active tier price/);
    await remover.query("ROLLBACK");

    await assert.rejects(
      observer.query("UPDATE pricing_tiers SET product_id = $1 WHERE id = $2", [other.productId, tierId]),
      /cannot reparent a pricing tier with prices/,
    );
    await assert.rejects(
      observer.query("UPDATE product_variants SET product_id = $1 WHERE id = $2", [other.productId, variantId]),
      /cannot reparent a variant with tier prices/,
    );
  } finally {
    await Promise.allSettled([activator.query("ROLLBACK"), remover.query("ROLLBACK")]);
    await Promise.all([observer.end(), activator.end(), remover.end()]);
  }
});

test("checkout product lock yields an atomic before-or-after tier snapshot", {
  skip: databaseUrl ? false : "TEST_DATABASE_URL is not configured",
}, async () => {
  assert.ok(databaseUrl);
  const observer = new Client({ connectionString: databaseUrl, });
  const checkout = new Client({ connectionString: databaseUrl, });
  const updater = new Client({ connectionString: databaseUrl, });
  await Promise.all([observer.connect(), checkout.connect(), updater.connect()]);
  try {
    const { productId, variantId, } = await createProductFixture(observer);
    const tier = await observer.query<{ id: number }>(`
      INSERT INTO pricing_tiers (product_id, minimum_quantity, active)
      VALUES ($1, 2, false) RETURNING id
    `, [productId]);
    const tierId = tier.rows[0]?.id;
    assert.ok(tierId);
    await observer.query(`
      INSERT INTO pricing_tier_prices (pricing_tier_id, variant_id, unit_price)
      VALUES ($1, $2, 90)
    `, [tierId, variantId]);
    await observer.query("UPDATE pricing_tiers SET active = true WHERE id = $1", [tierId]);

    await checkout.query("BEGIN");
    await lockProductsForPricing(transactionRequest(checkout, "checkout"), [productId]);
    const before = await checkout.query<{ unit_price: string }>(
      "SELECT unit_price FROM pricing_tier_prices WHERE pricing_tier_id = $1 AND variant_id = $2",
      [tierId, variantId],
    );
    const snapshot = quoteProductPricing(
      [{ baseUnitPrice: 100, productId, quantity: 2, variantId, }],
      [{ active: true, id: tierId, maximumQuantity: null, minimumQuantity: 2, productId, }],
      [{ pricingTierId: tierId, unitPrice: Number(before.rows[0]?.unit_price), variantId, }],
    );

    await updater.query("BEGIN");
    const updaterPid = await updater.query<{ pid: number }>("SELECT pg_backend_pid() AS pid");
    const update = updater.query(
      "UPDATE pricing_tier_prices SET unit_price = 80 WHERE pricing_tier_id = $1 AND variant_id = $2",
      [tierId, variantId],
    );
    assert.ok(updaterPid.rows[0]?.pid);
    await waitUntilBlocked(observer, updaterPid.rows[0].pid);
    assert.equal(snapshot.lineQuotes[0]?.effectiveUnitPrice, 90);
    assert.equal(snapshot.subtotal, 180);
    await checkout.query("COMMIT");
    await update;
    await updater.query("COMMIT");

    const after = await observer.query<{ unit_price: string }>(
      "SELECT unit_price FROM pricing_tier_prices WHERE pricing_tier_id = $1 AND variant_id = $2",
      [tierId, variantId],
    );
    assert.equal(Number(after.rows[0]?.unit_price), 80);
  } finally {
    await Promise.allSettled([checkout.query("ROLLBACK"), updater.query("ROLLBACK")]);
    await Promise.all([observer.end(), checkout.end(), updater.end()]);
  }
});
