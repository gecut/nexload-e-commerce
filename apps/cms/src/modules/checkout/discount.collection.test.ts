import assert from "node:assert/strict";
import test from "node:test";

import { APIError } from "payload";

import { Discounts } from "./discount.collection";

type Dates = { endsAt?: unknown; startsAt?: unknown };

/** What the check before a save makes of a code for 15 percent with these dates. */
function save(dates: Dates) {
  const [validate] = Discounts.hooks?.beforeValidate ?? [];

  assert.ok(validate);

  return validate({ data: { basisPoints: 1500, kind: "percentage", ...dates }, operation: "create" } as never) as Dates;
}

const noon = "2026-12-24T08:30:00.000Z";
const wholeDay = { endsAt: "2026-12-24T20:29:59.999Z", startsAt: "2026-12-23T20:30:00.000Z" };

test("a code for one day runs from the first to the last moment of that day in Tehran", () => {
  const { endsAt, startsAt } = save({ endsAt: noon, startsAt: noon });

  assert.deepEqual({ endsAt, startsAt }, wholeDay);
});

test("a second save moves no date", () => {
  const { endsAt, startsAt } = save(wholeDay);

  assert.deepEqual({ endsAt, startsAt }, wholeDay);
});

test("a code that ends before it starts is refused", () => {
  assert.throws(
    () => save({ endsAt: "2026-12-23T08:30:00.000Z", startsAt: noon }),
    (error) => (
      error instanceof APIError
      && error.status === 400
      && error.message === "تاریخ پایان نباید قبل از تاریخ شروع باشد."
    ),
  );
});

test("what is no date stays as it is, so the check of the field can answer", () => {
  // `null` is what a cleared date sends: read as a number it would be a day in 1970.
  for (const value of [undefined, null, "", "نامعتبر"]) {
    assert.equal(save({ endsAt: noon, startsAt: value }).startsAt, value);
    assert.equal(save({ endsAt: value, startsAt: noon }).endsAt, value);
    assert.doesNotThrow(() => save({ endsAt: value, startsAt: value }));
  }
});

test("an amount or a percent that is missing is refused with its own sentence", () => {
  const [validate] = Discounts.hooks?.beforeValidate ?? [];
  const refuse = (data: Record<string, unknown>, message: string) => {
    assert.throws(() => validate?.({ data: { ...wholeDay, ...data }, operation: "create" } as never), { message });
  };

  refuse({ fixedAmount: 0, kind: "fixed" }, "مبلغ تخفیف را وارد کنید؛ صفر قبول نیست.");
  refuse({ kind: "fixed" }, "مبلغ تخفیف را وارد کنید؛ صفر قبول نیست.");
  refuse({ basisPoints: 0, kind: "percentage" }, "درصد تخفیف باید بین ۰٫۰۱ تا ۱۰۰ باشد.");
});

test("a code without a kind is refused, switched on or off", () => {
  const [validate] = Discounts.hooks?.beforeValidate ?? [];
  const message = "برای «نوع تخفیف» یکی از گزینه‌ها را انتخاب کنید.";

  assert.ok(validate);
  for (const active of [true, false]) {
    for (const kind of [undefined, null]) {
      assert.throws(() => validate({ data: { ...wholeDay, active, kind }, operation: "create" } as never), { message });
    }
    // An update sends only what changes: the kind that is cleared, or another field of a row that never had one.
    const update = (data: object, originalDoc: object) => () => validate({ data, operation: "update", originalDoc } as never);

    assert.throws(update({ kind: null }, { ...wholeDay, active, basisPoints: 1500, kind: "percentage" }), { message });
    assert.throws(update({ active }, { ...wholeDay, kind: null }), { message });
  }
});
