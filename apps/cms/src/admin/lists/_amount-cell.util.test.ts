import type { ClientField } from "payload";

import assert from "node:assert/strict";
import test from "node:test";

import { amountText } from "./_amount-cell.util";

/** The cell of the column with this path, in a row of a list. Payload hands over the whole row. */
const cell = (accessor: string, rowData: Record<string, unknown>, cellData: unknown) => (
  amountText({ cellData, field: { accessor, name: "amount", type: "number" } as ClientField, rowData })
);

test("an amount of a group is shown in Toman, by the unit that is stored beside it", () => {
  const amount = 1_250_000;

  assert.equal(cell("amount.amount", { amount: { amount, unit: "IRT" } }, amount), "۱٬۲۵۰٬۰۰۰ تومان");
  assert.equal(cell("amount.amount", { amount: { amount, unit: "IRR" } }, amount), "۱۲۵٬۰۰۰ تومان");
  assert.equal(
    cell("payableAmount.amount", { baseAmount: { amount, unit: "IRT" }, payableAmount: { amount, unit: "IRR" } }, amount),
    "۱۲۵٬۰۰۰ تومان",
    "the unit of another group does not count",
  );
});

test("an amount outside a group is Toman, also a negative one", () => {
  assert.equal(cell("amount", { amount: -50_000 }, -50_000), "-۵۰٬۰۰۰ تومان");
  assert.equal(cell("amount", { amount: 0 }, 0), "۰ تومان");
});

test("a group that does not name its unit shows the bare number, because a guess can be ten times too much", () => {
  assert.equal(cell("amount.amount", { amount: { amount: 5000 } }, 5000), "۵٬۰۰۰");
  assert.equal(cell("amount.amount", { amount: { amount: 5000, unit: null } }, 5000), "۵٬۰۰۰");
});

test("no amount is a dash", () => {
  assert.equal(cell("amount.amount", { amount: null }, null), "—");
  assert.equal(cell("amount.amount", {}, undefined), "—");
});
