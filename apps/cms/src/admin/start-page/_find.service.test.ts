import type { Payload, ServerProps } from "payload";

import assert from "node:assert/strict";
import test from "node:test";

import { captureLogs } from "@repo/observability/testing";

import { searchWhere } from "@/shared/lib/list-search.util";

import { createStubDatabase, resultAfterTimeLimit } from "../../../test/dashboard-fixtures";
import { findEverywhere } from "./_find.service";

type CountCall = { collection: string; overrideAccess?: boolean; req: { user: unknown }; where: object };

const COLLECTIONS = ["orders", "custom-orders", "customers", "inquiries"] as const;

const user = { collection: "staff", id: 1, role: "employee", status: "active" } as unknown as ServerProps["user"];

const permissionsFor = (slugs: readonly string[]) => ({
  collections: Object.fromEntries(slugs.map((slug) => [slug, { fields: true, read: true }])),
}) as unknown as ServerProps["permissions"];

/** A database that answers every count through `answer` and keeps the calls. */
function stubPayload(answer: (call: CountCall) => number | Promise<number>) {
  const calls: { collection: string }[] = [];
  const payload = {
    count: async (call: CountCall) => {
      const { req, ...rest } = call;

      calls.push({ ...rest, user: req.user } as { collection: string });

      return { totalDocs: await answer(call) };
    },
    db: createStubDatabase(),
  } as unknown as Payload;

  return { calls, payload };
}

/** What Drizzle throws: its message and its parameters hold the words of the search. */
function failedQuery({ where }: CountCall): Error {
  const params = JSON.stringify(where);
  const cause = Object.assign(new Error(`canceling statement: ${params}`), { code: "55P03", detail: params });

  return Object.assign(new Error(`Failed query: select count(*)\nparams: ${params}`, { cause }), { params });
}

test("every collection is counted in order, with the search of its list and the rights of the person", async () => {
  const { calls, payload } = stubPayload(({ collection }) => collection.length);

  assert.deepEqual(await findEverywhere(payload, user, permissionsFor(COLLECTIONS), "مریم احمدی"), [
    { collection: "orders", count: 6 },
    { collection: "custom-orders", count: 13 },
    { collection: "customers", count: 9 },
    { collection: "inquiries", count: 9 },
  ]);
  assert.deepEqual(calls, COLLECTIONS.map((collection) => ({
    collection,
    overrideAccess: false,
    user,
    where: searchWhere(collection, "مریم احمدی"),
  })));
});

test("a collection that the person may not read is missing and is not counted", async () => {
  const capture = captureLogs("cms", "trace");
  const { calls, payload } = stubPayload(() => 1);
  const found = await findEverywhere(payload, user, permissionsFor(["orders", "inquiries"]), "مریم");

  assert.deepEqual(found.map(({ collection }) => collection), ["orders", "inquiries"]);
  assert.deepEqual(calls.map(({ collection }) => collection), ["orders", "inquiries"]);
  assert.deepEqual(await findEverywhere(payload, user, undefined, "مریم"), []);
  assert.deepEqual(await findEverywhere(payload, undefined, permissionsFor(COLLECTIONS), "مریم"), []);
  assert.equal(calls.length, 2);
  assert.equal(capture.lines.length, 0);
});

test("a text without a word counts nothing", async () => {
  const { calls, payload } = stubPayload(() => 1);

  for (const text of ["%", "   ", ""]) {
    assert.deepEqual(await findEverywhere(payload, user, permissionsFor(COLLECTIONS), text), []);
  }
  assert.equal(calls.length, 0);
});

test("a failed count is null, and its log line names the collection but never what was typed", async () => {
  const capture = captureLogs("cms", "trace");
  const { payload } = stubPayload((call) => {
    if (call.collection === "customers") throw failedQuery(call);

    return 2;
  });
  const found = await findEverywhere(payload, user, permissionsFor(COLLECTIONS), "مریم ۰۹۱۲۳۴۵");

  assert.deepEqual(found.map(({ count }) => count), [2, 2, null, 2]);

  const [record, ...rest] = capture.records();

  assert.equal(rest.length, 0);
  assert.ok(record);
  assert.equal(record.level, "warn");
  assert.equal(record.event, "admin.search.failed");
  assert.equal(record.outcome, "failure");
  assert.deepEqual(record.failedCollections, ["customers"]);
  assert.deepEqual(record.errorKinds, ["Error", "Error 55P03"]);
  for (const typed of ["مریم", "۰۹۱۲۳۴۵", "912345"]) assert.ok(!capture.lines.join("").includes(typed), typed);
});

test("a count that never answers is null after 5 seconds, and the others stay", async (context) => {
  const capture = captureLogs("cms", "trace");
  const { payload } = stubPayload(({ collection }) => (
    collection === "customers" ? new Promise<number>(() => {}) : 2
  ));
  const found = await resultAfterTimeLimit(context, () => (
    findEverywhere(payload, user, permissionsFor(COLLECTIONS), "مریم")
  ));

  assert.deepEqual(found.map(({ count }) => count), [2, 2, null, 2]);
  assert.deepEqual(capture.records().map(({ errorKinds, failedCollections }) => [errorKinds, failedCollections]), [
    [["TimeoutError"], ["customers"]],
  ]);
});

test("a database that is down writes one line", async () => {
  const capture = captureLogs("cms", "trace");
  const { payload } = stubPayload((call) => {
    throw failedQuery(call);
  });
  const found = await findEverywhere(payload, user, permissionsFor(COLLECTIONS), "مریم");

  assert.deepEqual(found.map(({ count }) => count), [null, null, null, null]);
  assert.deepEqual(capture.records().map(({ failedCollections }) => failedCollections), [[...COLLECTIONS]]);
});
