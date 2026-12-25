import type { Payload, ServerProps } from "payload";

import assert from "node:assert/strict";
import test from "node:test";

import { captureLogs } from "@repo/observability/testing";

import { createStubDatabase, resultAfterTimeLimit } from "../../../test/dashboard-fixtures";
import { countQueues } from "./count.service";

type CountCall = { collection: string; req: { user: unknown }; where: { status: { equals: string } } };

const user = { collection: "staff", id: 1, role: "employee", status: "active" } as unknown as ServerProps["user"];

const EMPLOYEE_COLLECTIONS = ["custom-orders", "inquiries", "orders", "reviews"];
const ADMIN_COLLECTIONS = [...EMPLOYEE_COLLECTIONS, "order-refunds"];

function permissionsFor(slugs: string[]): ServerProps["permissions"] {
  return {
    collections: Object.fromEntries(slugs.map((slug) => [slug, { fields: true, read: true }])),
  } as unknown as ServerProps["permissions"];
}

/** A database that answers every count through `answer` and keeps the calls. */
function stubPayload(answer: (collection: string) => number | Promise<number>) {
  const calls: object[] = [];
  const payload = {
    count: async ({ req, ...call }: CountCall) => {
      calls.push({ ...call, user: req.user });

      return { totalDocs: await answer(call.collection) };
    },
    db: createStubDatabase(),
  } as unknown as Payload;

  return { calls, payload };
}

const keysOf = (counts: Awaited<ReturnType<typeof countQueues>>) => (
  counts.map(({ queue }) => `${queue.collection}:${queue.status}`)
);

const EMPLOYEE_WAITING = [
  "orders:paid",
  "orders:processing",
  "custom-orders:deposit-paid",
  "custom-orders:design-review",
  "custom-orders:ready-to-ship",
  "inquiries:new",
  "reviews:pending",
];

test("an employee gets no refund row and no refund count runs", async () => {
  const capture = captureLogs("cms", "trace");
  const { calls, payload } = stubPayload((collection) => {
    if (collection === "order-refunds") throw new Error("Forbidden");

    return 2;
  });

  const counts = await countQueues("waiting", payload, user, permissionsFor(EMPLOYEE_COLLECTIONS));

  assert.deepEqual(keysOf(counts), EMPLOYEE_WAITING);
  assert.deepEqual(counts.map(({ count }) => count), [2, 2, 2, 2, 2, 2, 2]);
  assert.equal(calls.length, 7);
  assert.equal(capture.lines.length, 0);
});

test("an admin gets all eight waiting rows in order", async () => {
  const { calls, payload } = stubPayload(() => 0);
  const counts = await countQueues("waiting", payload, user, permissionsFor(ADMIN_COLLECTIONS));

  assert.deepEqual(keysOf(counts), ["order-refunds:pending", ...EMPLOYEE_WAITING]);
  assert.deepEqual(counts.map(({ count }) => count), [0, 0, 0, 0, 0, 0, 0, 0]);
  assert.deepEqual(calls[0], {
    collection: "order-refunds",
    overrideAccess: false,
    user,
    where: { status: { equals: "pending" } },
  });
});

test("the ongoing stage counts its own four rows, each as the person", async () => {
  const { calls, payload } = stubPayload(() => 1);
  const counts = await countQueues("ongoing", payload, user, permissionsFor(ADMIN_COLLECTIONS));
  const expected = [
    ["custom-orders", "in-production"],
    ["orders", "shipped"],
    ["custom-orders", "shipped"],
    ["inquiries", "in-review"],
  ];

  assert.deepEqual(keysOf(counts), expected.map((row) => row.join(":")));
  assert.deepEqual(calls, expected.map(([collection, status]) => ({
    collection,
    overrideAccess: false,
    user,
    where: { status: { equals: status } },
  })));
});

test("one failed count is null and the others stay", async () => {
  const capture = captureLogs("cms", "trace");
  const { payload } = stubPayload((collection) => {
    if (collection === "inquiries") throw new Error("table locked");

    return 4;
  });

  const counts = await countQueues("waiting", payload, user, permissionsFor(EMPLOYEE_COLLECTIONS));

  assert.deepEqual(counts.map(({ count }) => count), [4, 4, 4, 4, 4, null, 4]);

  const [record, ...rest] = capture.records();

  assert.equal(rest.length, 0);
  assert.ok(record);
  assert.equal(record.level, "warn");
  assert.equal(record.event, "admin.work_queue.count_failed");
  assert.equal(record.outcome, "failure");
  assert.equal(record.stage, "waiting");
  assert.deepEqual(record.failedQueues, ["inquiries:new"]);
  assert.match(JSON.stringify(record.err), /table locked/u);
});

test("a count that never answers is null after 5 seconds, and the others stay", async (context) => {
  const capture = captureLogs("cms", "trace");
  const { payload } = stubPayload((collection) => (
    collection === "inquiries" ? new Promise<number>(() => {}) : 4
  ));
  const counts = await resultAfterTimeLimit(context, () => (
    countQueues("waiting", payload, user, permissionsFor(EMPLOYEE_COLLECTIONS))
  ));

  assert.deepEqual(counts.map(({ count }) => count), [4, 4, 4, 4, 4, null, 4]);
  assert.deepEqual(capture.records().map(({ event, failedQueues }) => [event, failedQueues]), [
    ["admin.work_queue.count_failed", ["inquiries:new"]],
  ]);
});

test("a database that is down writes one line", async () => {
  const capture = captureLogs("cms", "trace");
  const { payload } = stubPayload(() => {
    throw new Error("connection refused");
  });

  const counts = await countQueues("waiting", payload, user, permissionsFor(ADMIN_COLLECTIONS));

  assert.deepEqual(counts.map(({ count }) => count), [null, null, null, null, null, null, null, null]);
  assert.equal(capture.lines.length, 1);
  assert.deepEqual(capture.records()[0]?.failedQueues, ["order-refunds:pending", ...EMPLOYEE_WAITING]);
});

test("without a user or without permissions nothing is counted", async () => {
  const { calls, payload } = stubPayload(() => 1);

  assert.deepEqual(await countQueues("waiting", payload, undefined, permissionsFor(ADMIN_COLLECTIONS)), []);
  assert.deepEqual(await countQueues("waiting", payload, user, undefined), []);
  assert.equal(calls.length, 0);
});
