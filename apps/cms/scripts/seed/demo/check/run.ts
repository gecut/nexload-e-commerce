import type { PayloadRequest } from "payload";

import { sql } from "@payloadcms/db-postgres";
import { createLocalReq } from "payload";

import type { SeedRuntime } from "../../seed-helpers";
import type { ShopRule } from "./rule";

import { customOrderRules } from "./custom-order-rules";
import { checkDemoCustomOrders, checkDemoOrders } from "./demo-orders";
import { orderRules } from "./order-rules";
import { paymentRules } from "./payment-rules";
import { shopRules } from "./shop-rules";

const SHOWN_ROWS = 5;

type Database = PayloadRequest["payload"]["db"]["drizzle"];

async function checkRules(database: Database, rules: readonly ShopRule[]): Promise<string[]> {
  const problems: string[] = [];

  for (const { broken, rule } of rules) {
    const { rows } = await database.execute<{ id: number }>(broken);

    if (rows.length === 0) continue;
    const ids = rows.slice(0, SHOWN_ROWS).map(({ id }) => id).join(", ");

    problems.push(`${rule}: ${rows.length} broken (${ids})`);
  }

  return problems;
}

/** The stock in the panel is the opening stock without what the orders hold; a closed order gave its pieces back. */
async function checkStock(database: Database, opening: ReadonlyMap<string, number>): Promise<string[]> {
  const { rows } = await database.execute<{ held: string; sku: string; stock: string }>(sql`
    SELECT variant.sku, variant.stock_quantity AS stock,
      coalesce(sum(item.quantity) FILTER (WHERE orders.id IS NOT NULL AND orders.stock_released_at IS NULL), 0) AS held
    FROM product_variants AS variant
    LEFT JOIN order_items AS item ON item.variant_id = variant.id
    LEFT JOIN orders ON orders.id = item.order_id
    GROUP BY variant.id
  `);
  const stored = new Map(rows.map(({ held, sku, stock }) => [sku, Number(stock) + Number(held)]));

  return [...opening]
    .filter(([sku, quantity]) => stored.get(sku) !== quantity)
    .map(([sku]) => `the stock of ${sku} is not its opening stock without the sold pieces`);
}

/** Reads the finished shop back and works everything out again. It ends the run with the list of what does not agree. */
export async function checkDemoShop({ now, payload }: SeedRuntime, opening: ReadonlyMap<string, number>): Promise<void> {
  const req = await createLocalReq({}, payload);
  const database = payload.db.drizzle;
  const problems = [
    ...await checkRules(database, [...orderRules, ...paymentRules, ...customOrderRules, ...shopRules(now)]),
    ...await checkStock(database, opening),
    ...await checkDemoOrders(req),
    ...await checkDemoCustomOrders(req),
  ];

  if (problems.length > 0) throw new Error(`The demo shop does not agree with itself:\n- ${problems.join("\n- ")}`);
}
