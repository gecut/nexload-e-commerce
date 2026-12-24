import type { SanitizedCollectionConfig, Where } from "payload";

import assert from "node:assert/strict";
import test from "node:test";

import { combineWhereConstraints, mergeListSearchAndWhere } from "payload/shared";

import { fixtureServiceUser, fixtureStaffUser } from "../../../test/commerce-fixtures";
import { staffListSearch } from "./list-search.service";
import { listSearchFields, searchWhere } from "./list-search.util";

const collection = {
  admin: { listSearchableFields: [...listSearchFields.orders] },
  slug: "orders",
} as unknown as SanitizedCollectionConfig;
const employee = fixtureStaffUser("employee");
const paid: Where = { status: { equals: "paid" } };
// What the filter builder of the list writes into the address.
const paidFilter: Where = { or: [{ and: [paid] }] };
const nothing: Where = { id: { in: [] } };

/** The query that Payload's own code builds for a typed text, as the screens of the panel do. */
const searched = (search: string, where?: Where) =>
  mergeListSearchAndWhere({ collectionConfig: collection, search, where });

function run(args: object, options: { operation?: string; user?: unknown } = {}): object {
  const { operation = "read", user = employee } = options;
  const hook = staffListSearch("orders");

  return hook({ args, collection, context: {}, operation, req: { user } } as unknown as Parameters<typeof hook>[0]) as object;
}

function expected(text: string): Where {
  const where = searchWhere("orders", text);

  assert.ok(where);

  return where;
}

for (const operation of ["read", "count", "readDistinct", "update", "delete"]) {
  test(`${operation}: a typed name becomes the search for every word`, () => {
    const args = { limit: 25, where: searched("مریم احمدی") };
    const before = structuredClone(args);

    assert.deepEqual(run(args, { operation }), { limit: 25, where: expected("مریم احمدی") });
    assert.deepEqual(args, before);
  });

  test(`${operation}: the filter beside the typed text stays`, () => {
    const args = { where: searched("مریم احمدی", paid) };
    const before = structuredClone(args);

    assert.deepEqual(run(args, { operation }), { where: { and: [paid, expected("مریم احمدی")] } });
    assert.deepEqual(args, before);
  });
}

/** The entries of a query without the `and` groups around them, which only say how often it was translated. */
const conditions = (where: Where): Where[] => (Array.isArray(where.and) ? where.and.flatMap(conditions) : [where]);

for (const text of ["مریم 0912-123-0077", "مریم 989121230077", "۰۹۱۲ ۱۲۳ ۰۰۷۷", "مریم احمدی", "0912"]) {
  test(`the start page counts ${JSON.stringify(text)} with the query of the list`, () => {
    const page = run({ where: expected(text) }, { operation: "count" }) as { where: Where };
    const list = run({ where: searched(text) }) as { where: Where };

    assert.deepEqual(conditions(page.where), conditions(list.where));
  });
}

// The three places where the panel builds such a query, each in its own order.
test("the list view puts the text after the filter of the address", () => {
  const where = searched("0912", combineWhereConstraints([paidFilter, undefined]));

  assert.deepEqual(run({ where }), { where: { and: [paidFilter, expected("0912")] } });
});

test("bulk delete puts the text after the chosen rows", () => {
  const chosen: Where = { id: { in: [7, 9] } };

  assert.deepEqual(run({ where: searched("۰۹۱۲", { and: [chosen] }) }, { operation: "delete" }), {
    where: { and: [chosen, expected("0912")] },
  });
  assert.deepEqual(run({ where: searched("۰۹۱۲", { id: { not_equals: "" } }) }, { operation: "delete" }), {
    where: { and: [{ id: { not_equals: "" } }, expected("0912")] },
  });
});

test("bulk edit puts the text before the chosen rows", () => {
  const chosen: Where = { id: { in: [7, 9] } };

  assert.deepEqual(run({ where: combineWhereConstraints([searched("۰۹۱۲"), chosen]) }, { operation: "update" }), {
    where: { and: [expected("0912"), chosen] },
  });
  assert.deepEqual(
    run({ where: combineWhereConstraints([paidFilter, searched("۰۹۱۲"), paidFilter]) }, { operation: "update" }),
    { where: { and: [paidFilter, expected("0912"), paidFilter] } },
  );
});

for (const text of ["%", "   ", "_ \\"]) {
  test(`the text ${JSON.stringify(text)} matches no row at all`, () => {
    assert.deepEqual(run({ where: searched(text) }, { operation: "delete" }), { where: nothing });
    assert.deepEqual(run({ where: searched(text, paid) }, { operation: "delete" }), { where: { and: [paid, nothing] } });
    assert.deepEqual(
      run({ where: combineWhereConstraints([searched(text), { id: { not_equals: "" } }]) }, { operation: "update" }),
      { where: { and: [nothing, { id: { not_equals: "" } }] } },
    );
  });
}

// `DeleteMany` hands its own query to Payload's merge, which pushes the group into it, so a second click sends two.
test("bulk delete sent a second time replaces the text both times", () => {
  const chosen: Where = { and: [{ id: { in: [7, 9] } }] };

  searched("%", chosen);
  assert.deepEqual(run({ where: searched("%", chosen) }, { operation: "delete" }), {
    where: { and: [{ id: { in: [7, 9] } }, nothing, nothing] },
  });
});

test("two groups with two texts each get their own search", () => {
  assert.deepEqual(run({ where: { and: [searched("مریم"), paid, searched("۰۹۱۲")] } }), {
    where: { and: [expected("مریم"), paid, expected("0912")] },
  });
});

const group = (text: unknown) => listSearchFields.orders.map((field) => ({ [field]: { like: text } }));
const untouched: [name: string, args: object, user?: unknown][] = [
  ["a customer", { where: searched("مریم") }, { collection: "customers", id: 1, status: "active" }],
  ["a service account", { where: searched("مریم") }, fixtureServiceUser()],
  ["a disabled colleague", { where: searched("مریم") }, { ...employee, status: "disabled" }],
  ["nobody", { where: searched("مریم") }, null],
  ["a call without a query", { id: 1 }],
  ["an empty query", { where: {} }],
  ["the filter of a list", { where: { or: [{ and: [{ phone: { like: "x" } }] }] } }],
  ["a group with a missing field", { where: { or: group("مریم").slice(1) } }],
  ["a group with one more field", { where: { or: [...group("مریم"), { status: { like: "مریم" } }] } }],
  ["a group in another order", { where: { or: group("مریم").reverse() } }],
  ["a group with two texts", { where: { or: [...group("مریم").slice(0, 4), { trackingCode: { like: "احمدی" } }] } }],
  ["a group with a second operator", {
    where: { or: [...group("مریم").slice(0, 4), { trackingCode: { exists: true, like: "مریم" } }] },
  }],
  ["a group with a second key beside it", { where: { ...searched("مریم"), status: { equals: "paid" } } }],
  ["a group whose text is no text", { where: { or: group(["%"]) } }],
  ["a group inside another one", { where: { and: [{ and: [searched("مریم")] }] } }],
  ["a list that is no list", { where: { and: { 0: searched("مریم") } } }],
];

for (const [name, args, user = employee] of untouched) {
  test(`${name}: the arguments come back as they are`, () => {
    assert.equal(run(args, { user }), args);
  });
}
