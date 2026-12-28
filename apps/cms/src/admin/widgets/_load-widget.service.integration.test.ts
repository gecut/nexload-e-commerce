import type { Payload, ServerProps } from "payload";

import assert from "node:assert/strict";
import test, { after } from "node:test";

import { captureLogs } from "@repo/observability/testing";
import { createLocalReq, getAccessResults } from "payload";

import { createFixtureStaff } from "../../../test/commerce-fixtures";
import { integrationPayload } from "../../../test/integration";

const payload = await integrationPayload();

if (!payload) {
  test.skip("TEST_DATABASE_URL is not set", () => {});
} else {
  const database: Payload = payload;
  const cleanup: (() => Promise<unknown>)[] = [];
  const { countQueues } = await import("@/admin/work-queues/count.service");
  const { readBestSellers } = await import("./_best-sellers.service");
  const { readIncome } = await import("./_income.service");
  const { loadWidget } = await import("./_load-widget.service");

  after(async () => {
    for (const run of cleanup.reverse()) await run();
  });

  /** Holds `order_refunds` as a migration does, on a connection of its own, while `run` works. */
  async function whileRefundsAreLocked<Result>(
    run: (waitingQueries: () => Promise<number>) => Promise<Result>,
  ): Promise<Result> {
    assert.ok(database.db.pg);

    const client = new database.db.pg.Client({ connectionString: process.env.TEST_DATABASE_URL });

    await client.connect();
    try {
      await client.query("BEGIN");
      await client.query("SET LOCAL lock_timeout = '3s'");
      await client.query("LOCK TABLE order_refunds IN ACCESS EXCLUSIVE MODE");

      return await run(async () => {
        const { rows } = await client.query<{ waiting: number }>(`
          SELECT count(*)::int AS waiting
          FROM pg_stat_activity
          WHERE datname = current_database() AND wait_event_type = 'Lock'
        `);

        return rows[0]?.waiting ?? -1;
      });
    } finally {
      await client.query("ROLLBACK").finally(() => client.end());
    }
  }

  test("a locked table fails its own count and card in time, and leaves no query behind", { timeout: 20_000 }, async () => {
    const staff = await createFixtureStaff(database, "admin");

    cleanup.push(() => database.delete({
      collection: "staff", context: { skipRevalidate: true }, id: staff.id, overrideAccess: true,
    }));

    const user = { ...staff, collection: "staff" } as ServerProps["user"];
    const req = await createLocalReq({ user }, database);
    const permissions = await getAccessResults({ req });
    const capture = captureLogs("cms", "trace");

    await whileRefundsAreLocked(async (waitingQueries) => {
      const start = performance.now();
      const reads = Promise.all([
        countQueues("waiting", database, user, permissions),
        loadWidget("income", () => readIncome(req)),
        loadWidget("best-sellers", () => readBestSellers(req)),
      ]);
      const answer = await Promise.race([reads, new Promise<null>((resolve) => { setTimeout(resolve, 7000, null); })]);

      assert.ok(answer, "the reads still wait for the lock");
      assert.ok(performance.now() - start < 5500);

      const [counts, income, bestSellers] = answer;

      assert.deepEqual(
        counts.filter(({ count }) => count === null).map(({ queue }) => queue.collection),
        ["order-refunds"],
      );
      assert.equal(counts.length, 10);
      assert.deepEqual(income, { status: "failed" });
      assert.equal(bestSellers.status, "ready");
      assert.equal(await waitingQueries(), 0);
      assert.equal(database.db.pool.idleCount, database.db.pool.totalCount);
    });

    assert.deepEqual(
      capture.records().map(({ event, level }) => [level, event]).sort(),
      [["warn", "admin.widget.failed"], ["warn", "admin.work_queue.count_failed"]],
    );
  });
}
