import type { ClientField } from "payload";

import assert from "node:assert/strict";
import test from "node:test";

import { flattenTopLevelFields } from "payload/shared";

import configPromise from "../../payload.config";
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

test("the columns that Payload makes of the invoice, the attempt and the refund name their group", async () => {
  const { collections } = await configPromise;

  for (const [slug, group] of [["payment-invoices", "amount"], ["payment-attempts", "payableAmount"], ["payment-refunds", "amount"]] as const) {
    const fields = collections.find((collection) => collection.slug === slug)?.fields ?? [];
    const field = flattenTopLevelFields(fields, { moveSubFieldsToTop: true })
      .find((one) => "accessor" in one && one.accessor === `${group}.amount`);

    assert.ok(field, slug);
    assert.equal(
      amountText({ cellData: 1_250_000, field: field as ClientField, rowData: { [group]: { amount: 1_250_000, unit: "IRR" } } }),
      "۱۲۵٬۰۰۰ تومان",
      slug,
    );
  }
});

test("an amount outside a group is Toman, also a negative one", () => {
  assert.equal(cell("amount", { amount: -50_000 }, -50_000), "\u200E−۵۰٬۰۰۰ تومان");
  assert.equal(cell("amount", { amount: 0 }, 0), "۰ تومان");
});

test("a group that does not name its unit shows the bare number, because a guess can be ten times too much", () => {
  assert.equal(cell("amount.amount", { amount: { amount: 5000 } }, 5000), "۵٬۰۰۰");
  assert.equal(cell("amount.amount", { amount: { amount: 5000, unit: null } }, 5000), "۵٬۰۰۰");
});

test("a column that does not say its group shows the bare number too", () => {
  const field = { name: "amount", type: "number" } as ClientField;

  assert.equal(amountText({ cellData: 5000, field, rowData: { amount: { amount: 5000, unit: "IRR" } } }), "۵٬۰۰۰");
});

test("an amount with a fraction shows the bare number, because no such Toman or Rial exists", () => {
  assert.equal(cell("amount", { amount: 1250.5 }, 1250.5), "۱٬۲۵۰٫۵");
  assert.equal(cell("amount.amount", { amount: { amount: 1250.5, unit: "IRT" } }, 1250.5), "۱٬۲۵۰٫۵");
  assert.equal(cell("amount.amount", { amount: { amount: 1250.5, unit: "IRR" } }, 1250.5), "۱٬۲۵۰٫۵");
});

test("no amount is a dash", () => {
  assert.equal(cell("amount.amount", { amount: null }, null), "—");
  assert.equal(cell("amount.amount", {}, undefined), "—");
});
