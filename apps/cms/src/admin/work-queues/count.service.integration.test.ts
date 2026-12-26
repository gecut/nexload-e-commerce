import type { Payload, ServerProps } from "payload";

import assert from "node:assert/strict";
import test, { after } from "node:test";

import { createLocalReq, getAccessResults } from "payload";

import { createFixtureCustomer, createFixtureOrder, createFixtureStaff } from "../../../test/commerce-fixtures";
import { integrationPayload } from "../../../test/integration";

const payload = await integrationPayload();

if (!payload) {
  test.skip("TEST_DATABASE_URL is not set", () => {});
} else {
  const database: Payload = payload;
  const context = { skipRevalidate: true } as const;
  const cleanup: (() => Promise<unknown>)[] = [];
  const { countQueues } = await import("./count.service");

  after(async () => {
    for (const run of cleanup.reverse()) await run();
  });

  /** The waiting counts as the panel reads them for a person of this role. */
  async function waitingCountsFor(role: "admin" | "employee") {
    const staff = await createFixtureStaff(database, role);

    cleanup.push(() => database.delete({ collection: "staff", context, id: staff.id, overrideAccess: true }));
    const user = { ...staff, collection: "staff" } as ServerProps["user"];
    const permissions = await getAccessResults({ req: await createLocalReq({ user }, database) });

    return () => countQueues("waiting", database, user, permissions);
  }

  test("an employee gets seven counts and an admin eight, from the real access rules", async () => {
    const employeeCounts = await (await waitingCountsFor("employee"))();
    const adminCounts = await (await waitingCountsFor("admin"))();

    assert.equal(employeeCounts.length, 7);
    assert.ok(employeeCounts.every(({ queue }) => queue.collection !== "order-refunds"));
    assert.equal(adminCounts.length, 8);
    assert.equal(adminCounts[0]?.queue.collection, "order-refunds");
    assert.ok([...employeeCounts, ...adminCounts].every(({ count }) => typeof count === "number"));
  });

  test("a paid order raises the count of the new orders by one", async () => {
    const readCounts = await waitingCountsFor("employee");
    const newOrders = async () => (
      (await readCounts()).find(({ queue }) => queue.collection === "orders" && queue.status === "paid")?.count
    );
    const before = await newOrders();

    assert.ok(typeof before === "number");

    const customer = await createFixtureCustomer(database);

    cleanup.push(() => database.delete({ collection: "customers", context, id: customer.id, overrideAccess: true }));
    const order = await createFixtureOrder(database, { customer, items: [], status: "paid" });

    cleanup.push(() => database.delete({ collection: "orders", context, id: order.id, overrideAccess: true }));

    assert.equal(await newOrders(), before + 1);
  });
}
