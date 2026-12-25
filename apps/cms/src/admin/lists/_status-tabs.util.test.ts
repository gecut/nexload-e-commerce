import type { Where } from "payload";

import assert from "node:assert/strict";
import test from "node:test";

import { activeTab, tabWhere } from "./_status-tabs.util";

const paid = { status: { equals: "paid" } };

test("a tab filters by its status in the short form, and «همه» filters nothing", () => {
  assert.deepEqual(tabWhere("paid"), { status: { equals: "paid" } });
  assert.deepEqual(tabWhere(null), {});
});

test("without a filter «همه» is on, also after the last filter of the panel is removed", () => {
  const empty: (undefined | Where)[] = [undefined, {}, { or: [] }];

  for (const where of empty) {
    assert.equal(activeTab(where), null, JSON.stringify(where));
  }
});

test("one status is its tab, in the form of a link and in the form of the filter panel", () => {
  assert.equal(activeTab(paid), "paid");
  assert.equal(activeTab({ or: [{ and: [paid] }] }), "paid");
});

test("any other filter is no tab", () => {
  const second = { finalAmount: { greater_than: 1000 } };
  const others: Where[] = [
    { status: { in: ["paid"] } },
    { or: [{ and: [{ status: { in: ["paid"] } }] }] },
    { ...paid, ...second },
    { or: [{ and: [paid, second] }] },
    { or: [{ and: [paid] }, { and: [second] }] },
    { or: [{ and: [paid] }], ...second },
    { status: { equals: "paid", exists: true } },
    second,
    // The filter panel has a row, but no value yet.
    { or: [{ and: [{ status: { equals: undefined } }] }] },
  ];

  for (const where of others) {
    assert.equal(activeTab(where), undefined, JSON.stringify(where));
  }
});
