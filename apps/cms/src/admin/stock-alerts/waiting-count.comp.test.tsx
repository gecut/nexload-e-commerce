import type { UIFieldServerProps } from "payload";

import assert from "node:assert/strict";
import test from "node:test";

import { fixtureStaffUser } from "../../../test/commerce-fixtures";
import { createStubDatabase, renderCard, textOf } from "../../../test/dashboard-fixtures";
import { WaitingCountCell, WaitingCountField } from "./waiting-count.comp";

/** A shop where so many customers wait for one model, that writes down what is counted for its page. */
function shopWith(totalDocs: number) {
  const calls: { collection: string; where: unknown }[] = [];

  return {
    calls,
    payload: {
      count: async (call: (typeof calls)[number]) => {
        calls.push(call);

        return { totalDocs };
      },
    },
  };
}

const cellOf = (payload: object, rowData?: object) => WaitingCountCell({ payload, rowData } as never);
const fieldOf = (payload: object, data: object, user: unknown = fixtureStaffUser("employee")) => (
  WaitingCountField({ data, payload, req: { user } } as unknown as UIFieldServerProps)
);

void test("a row shows the number of its own model, and a dash when nobody waits for it", async () => {
  const payload = { db: createStubDatabase(async () => ({ rows: [{ id: 7, waiting: "12" }, { id: 9, waiting: "3" }] })) };

  assert.equal(await cellOf(payload, { id: 7 }), "۱۲");
  assert.equal(await cellOf(payload, { id: 8 }), "—");
});

void test("the page of a model counts only the waiting customers of this model, and says how many", async () => {
  const { calls, payload } = shopWith(3);

  assert.ok(textOf(renderCard(await fieldOf(payload, { id: 7 }))).includes("|مشتری‌های منتظر|۳ نفر|"));
  assert.deepEqual(calls.map(({ collection, where }) => ({ collection, where })), [{
    collection: "stock-alerts",
    where: { and: [{ variant: { equals: 7 } }, { status: { equals: "waiting" } }] },
  }]);
});

void test("a model that nobody waits for has a sentence on its page", async () => {
  assert.ok(renderCard(await fieldOf(shopWith(0).payload, { id: 7 })).includes("کسی منتظر این مدل نیست."));
});

void test("without a model or for a stranger nothing is counted", async () => {
  const { calls, payload } = shopWith(3);
  let reads = 0;
  const db = createStubDatabase(async () => { reads += 1; });

  assert.equal(await cellOf({ ...payload, db }), null);
  assert.equal(await fieldOf(payload, {}), null);
  assert.equal(await fieldOf(payload, { id: 7 }, null), null);
  assert.deepEqual([calls, reads], [[], 0]);
});
