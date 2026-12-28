import assert from "node:assert/strict";
import test from "node:test";

import { saleToStore } from "./sales";

const now = new Date("2026-12-27T10:00:00.000Z");
const none = { saleFrom: null, salePrice: null, saleUntil: null, };
const window = (saleFrom: string, saleUntil: string) => ({ saleFrom, salePrice: 90_000, saleUntil, });

test("a first run writes the window around its own time, on whole hours of Tehran", () => {
  assert.deepEqual(saleToStore({ from: -6, price: 90_000, slug: "hat", until: 5, }, none, now), {
    saleFrom: "2026-12-21T09:30:00.000Z",
    salePrice: 90_000,
    saleUntil: "2027-01-01T09:30:00.000Z",
  });
});

test("a sale that still runs, still comes or is over stays as it is on a later run", () => {
  const sale = { price: 90_000, slug: "hat", };

  assert.equal(saleToStore({ ...sale, from: -6, until: 5, }, window("2026-12-20T00:00:00.000Z", "2026-12-28T00:00:00.000Z"), now), null);
  assert.equal(saleToStore({ ...sale, from: 3, until: 10, }, window("2026-12-28T00:00:00.000Z", "2027-01-03T00:00:00.000Z"), now), null);
  assert.equal(saleToStore({ ...sale, from: -30, until: -20, }, window("2026-11-01T00:00:00.000Z", "2026-11-10T00:00:00.000Z"), now), null);
});

test("a running sale that ended since the first run goes on, and its start does not move", () => {
  assert.deepEqual(
    saleToStore({ from: -6, price: 90_000, slug: "hat", until: 5, }, window("2026-12-01T00:00:00.000Z", "2026-12-12T00:00:00.000Z"), now),
    { saleFrom: "2026-12-01T00:00:00.000Z", salePrice: 90_000, saleUntil: "2027-01-01T09:30:00.000Z", },
  );
});

test("a coming sale that started since the first run is announced again", () => {
  assert.deepEqual(
    saleToStore({ from: 3, price: 90_000, slug: "hat", until: 10, }, window("2026-12-20T00:00:00.000Z", "2026-12-26T00:00:00.000Z"), now),
    { saleFrom: "2026-12-30T09:30:00.000Z", salePrice: 90_000, saleUntil: "2027-01-06T09:30:00.000Z", },
  );
});
