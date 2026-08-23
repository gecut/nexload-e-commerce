import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test from "node:test";

import { Client } from "pg";

// eslint-disable-next-line turbo/no-undeclared-env-vars
const databaseUrl = process.env.TEST_DATABASE_URL;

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

async function createFixture(client: Client) {
  const suffix = randomUUID();
  const product = await client.query<{ id: number }>(`
    INSERT INTO products (title, slug, status)
    VALUES ($1, $2, 'draft') RETURNING id
  `, [`Discount ${suffix}`, `discount-${suffix}`]);
  const discount = await client.query<{ id: number }>(`
    INSERT INTO discounts (
      code, kind, basis_points, min_subtotal, starts_at, ends_at, scope, active
    ) VALUES ($1, 'percentage', 1000, 0, now() - interval '1 day',
      now() + interval '1 day', 'products', false) RETURNING id
  `, [`discount-${suffix}`]);
  const productId = product.rows[0]?.id;
  const discountId = discount.rows[0]?.id;
  assert.ok(productId && discountId);
  return { discountId, productId, };
}

test("database serializes activation with last-target deletion", {
  skip: databaseUrl ? false : "TEST_DATABASE_URL is not configured",
}, async () => {
  assert.ok(databaseUrl);
  const observer = new Client({ connectionString: databaseUrl, });
  const activator = new Client({ connectionString: databaseUrl, });
  const remover = new Client({ connectionString: databaseUrl, });
  await Promise.all([observer.connect(), activator.connect(), remover.connect()]);
  const fixture = await createFixture(observer);
  const target = await observer.query<{ id: number }>(`
    INSERT INTO discount_products (discount_id, product_id)
    VALUES ($1, $2) RETURNING id
  `, [fixture.discountId, fixture.productId]);
  const targetId = target.rows[0]?.id;
  assert.ok(targetId);
  try {
    await activator.query("BEGIN");
    await activator.query("UPDATE discounts SET active = true WHERE id = $1", [fixture.discountId]);
    await remover.query("BEGIN");
    const pid = await remover.query<{ pid: number }>("SELECT pg_backend_pid() AS pid");
    const deletion = remover.query("DELETE FROM discount_products WHERE id = $1", [targetId]);
    assert.ok(pid.rows[0]?.pid);
    await waitUntilBlocked(observer, pid.rows[0].pid);
    await activator.query("COMMIT");
    await assert.rejects(deletion, /active scoped discount requires at least one target/);
    await remover.query("ROLLBACK");

    await assert.rejects(
      observer.query("UPDATE discounts SET scope = 'all' WHERE id = $1", [fixture.discountId]),
      /all-scope discount cannot retain scoped targets/,
    );
  } finally {
    await Promise.allSettled([activator.query("ROLLBACK"), remover.query("ROLLBACK")]);
    await observer.query("UPDATE discounts SET active = false WHERE id = $1", [fixture.discountId]);
    await observer.query("DELETE FROM discount_products WHERE discount_id = $1", [fixture.discountId]);
    await observer.query("DELETE FROM discounts WHERE id = $1", [fixture.discountId]);
    await observer.query("DELETE FROM products WHERE id = $1", [fixture.productId]);
    await Promise.all([observer.end(), activator.end(), remover.end()]);
  }
});

test("target insertion cannot invert the discount row and advisory lock order", {
  skip: databaseUrl ? false : "TEST_DATABASE_URL is not configured",
  timeout: 10_000,
}, async () => {
  assert.ok(databaseUrl);
  const observer = new Client({ connectionString: databaseUrl, });
  const updater = new Client({ connectionString: databaseUrl, });
  const targetWriter = new Client({ connectionString: databaseUrl, });
  await Promise.all([observer.connect(), updater.connect(), targetWriter.connect()]);
  const fixture = await createFixture(observer);
  try {
    await updater.query("BEGIN");
    await updater.query("SELECT id FROM discounts WHERE id = $1 FOR UPDATE", [fixture.discountId]);
    await targetWriter.query("BEGIN");
    const writerPid = await targetWriter.query<{ pid: number }>("SELECT pg_backend_pid() AS pid");
    const insertion = targetWriter.query(
      "INSERT INTO discount_products (discount_id, product_id) VALUES ($1, $2)",
      [fixture.discountId, fixture.productId],
    );
    assert.ok(writerPid.rows[0]?.pid);
    await waitUntilBlocked(observer, writerPid.rows[0].pid);

    await updater.query("UPDATE discounts SET active = false WHERE id = $1", [fixture.discountId]);
    await updater.query("COMMIT");
    await insertion;
    await targetWriter.query("COMMIT");

    const targets = await observer.query<{ count: string }>(
      "SELECT count(*)::text AS count FROM discount_products WHERE discount_id = $1",
      [fixture.discountId],
    );
    assert.equal(targets.rows[0]?.count, "1");
  } finally {
    await Promise.allSettled([updater.query("ROLLBACK"), targetWriter.query("ROLLBACK")]);
    await observer.query("UPDATE discounts SET active = false WHERE id = $1", [fixture.discountId]);
    await observer.query("DELETE FROM discount_products WHERE discount_id = $1", [fixture.discountId]);
    await observer.query("DELETE FROM discounts WHERE id = $1", [fixture.discountId]);
    await observer.query("DELETE FROM products WHERE id = $1", [fixture.productId]);
    await Promise.all([observer.end(), updater.end(), targetWriter.end()]);
  }
});

test("product category changes wait behind the product quote lock", {
  skip: databaseUrl ? false : "TEST_DATABASE_URL is not configured",
}, async () => {
  assert.ok(databaseUrl);
  const observer = new Client({ connectionString: databaseUrl, });
  const quote = new Client({ connectionString: databaseUrl, });
  const editor = new Client({ connectionString: databaseUrl, });
  await Promise.all([observer.connect(), quote.connect(), editor.connect()]);
  const fixture = await createFixture(observer);
  const category = await observer.query<{ id: number }>(`
    INSERT INTO categories (title, slug, active)
    VALUES ($1, $2, true) RETURNING id
  `, [`Category ${randomUUID()}`, `category-${randomUUID()}`]);
  const categoryId = category.rows[0]?.id;
  assert.ok(categoryId);
  try {
    await quote.query("BEGIN");
    await quote.query("SELECT id FROM products WHERE id = $1 FOR UPDATE", [fixture.productId]);
    await editor.query("BEGIN");
    const pid = await editor.query<{ pid: number }>("SELECT pg_backend_pid() AS pid");
    const insertion = editor.query(
      "INSERT INTO product_categories (product_id, category_id) VALUES ($1, $2)",
      [fixture.productId, categoryId],
    );
    assert.ok(pid.rows[0]?.pid);
    await waitUntilBlocked(observer, pid.rows[0].pid);
    await quote.query("COMMIT");
    await insertion;
    await editor.query("COMMIT");
  } finally {
    await Promise.allSettled([quote.query("ROLLBACK"), editor.query("ROLLBACK")]);
    await observer.query("DELETE FROM product_categories WHERE product_id = $1", [fixture.productId]);
    await observer.query("DELETE FROM discounts WHERE id = $1", [fixture.discountId]);
    await observer.query("DELETE FROM products WHERE id = $1", [fixture.productId]);
    await observer.query("DELETE FROM categories WHERE id = $1", [categoryId]);
    await Promise.all([observer.end(), quote.end(), editor.end()]);
  }
});
