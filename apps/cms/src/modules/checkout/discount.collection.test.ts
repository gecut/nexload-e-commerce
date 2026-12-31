import assert from "node:assert/strict";
import test from "node:test";

import { APIError, ValidationError } from "payload";

import { Discounts } from "./discount.collection";

type Dates = { endsAt?: unknown; startsAt?: unknown };

/** What the check before a save makes of a code for 15 percent with these dates. */
function save(dates: Dates) {
  const [validate] = Discounts.hooks?.beforeValidate ?? [];

  assert.ok(validate);

  return validate({ data: { basisPoints: 1500, kind: "percentage", ...dates }, operation: "create" } as never) as Dates;
}

const noon = "2026-12-24T08:30:00.000Z";
const WRONG_ORDER = "تاریخ پایان نباید قبل از تاریخ شروع باشد.";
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
      && error.message === WRONG_ORDER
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

test("a cap of zero is refused, because an empty cap is the one that means no cap", () => {
  const [validate] = Discounts.hooks?.beforeValidate ?? [];
  const saveCap = (maxDiscount: unknown, kind = "percentage") => validate?.({
    data: { ...wholeDay, basisPoints: 1500, fixedAmount: 50_000, kind, maxDiscount },
    operation: "create",
  } as never) as { maxDiscount?: unknown };

  assert.throws(() => saveCap(0), {
    message: "سقف مبلغ تخفیف باید بیشتر از صفر باشد. اگر سقف ندارد، آن را خالی بگذارید.",
    status: 400,
  });
  for (const cap of [undefined, null, 1, 500_000]) {
    assert.equal(saveCap(cap).maxDiscount, cap);
  }
  // A fixed amount has no cap: what is left from a percentage goes.
  assert.equal(saveCap(0, "fixed").maxDiscount, null);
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

test("a date that is sent alone is checked against the stored one, and both become whole days", () => {
  const [validate] = Discounts.hooks?.beforeValidate ?? [];
  const stored = { basisPoints: 1500, endsAt: "2026-12-26T08:30:00.000Z", kind: "percentage", startsAt: noon };
  const update = (data: Dates) => validate?.({ data, operation: "update", originalDoc: stored } as never) as Dates;

  const { endsAt, startsAt } = update({ startsAt: "2026-12-25T08:30:00.000Z" });

  assert.deepEqual({ endsAt, startsAt }, { endsAt: "2026-12-26T20:29:59.999Z", startsAt: "2026-12-24T20:30:00.000Z" });
  assert.throws(() => update({ startsAt: "2026-12-27T08:30:00.000Z" }), { message: WRONG_ORDER });
  assert.throws(() => update({ endsAt: "2026-12-23T08:30:00.000Z" }), { message: WRONG_ORDER });
});

test("a code that was stored at noon gets its whole days when another field is saved", () => {
  const [validate] = Discounts.hooks?.beforeValidate ?? [];
  const originalDoc = { basisPoints: 1500, endsAt: noon, kind: "percentage", startsAt: noon };
  const { endsAt, startsAt } = validate?.({ data: { usageLimit: 5 }, operation: "update", originalDoc } as never) as Dates;

  assert.deepEqual({ endsAt, startsAt }, wholeDay);
});

test("a date is read in Tehran, however it is written", () => {
  for (const day of [new Date(noon), "2026-12-24T23:00:00", "2026-12-24"]) {
    const { endsAt, startsAt } = save({ endsAt: day, startsAt: day });

    assert.deepEqual({ endsAt, startsAt }, wholeDay);
  }
  assert.throws(() => save({ endsAt: new Date("2026-12-23T08:30:00.000Z"), startsAt: noon }), { message: WRONG_ORDER });
});

test("a year that the calendar does not know is refused", () => {
  const refusal = { message: "تاریخ شروع یا پایان درست نیست. تاریخ دیگری انتخاب کنید.", status: 400 };

  assert.throws(() => save({ endsAt: noon, startsAt: "0001-01-01T08:30:00.000Z" }), refusal);
  assert.throws(() => save({ endsAt: "9999-12-31T08:30:00.000Z", startsAt: noon }), refusal);
});

test("a refusal names its field, so the page can go to it, and its message is the sentence that the edit form shows", () => {
  const [validate] = Discounts.hooks?.beforeValidate ?? [];
  const percentage = { ...wholeDay, basisPoints: 1500, kind: "percentage" };
  const refusals: [path: string, data: object][] = [
    ["kind", { ...percentage, kind: null }],
    ["basisPoints", { ...percentage, basisPoints: null }],
    ["fixedAmount", { ...percentage, fixedAmount: 0, kind: "fixed" }],
    ["maxDiscount", { ...percentage, maxDiscount: 0 }],
    ["endsAt", { ...percentage, endsAt: "2026-12-20T08:30:00.000Z" }],
    ["startsAt", { ...percentage, startsAt: "0001-01-01T08:30:00.000Z" }],
    ["endsAt", { ...percentage, endsAt: "9999-12-31T08:30:00.000Z" }],
  ];

  for (const [path, data] of refusals) {
    assert.throws(
      () => validate?.({ data, operation: "create" } as never),
      (error) => {
        assert.ok(error instanceof APIError);
        assert.equal(error.status, 400);
        assert.deepEqual(error.data, { errors: [{ message: error.message, path }] });

        return true;
      },
    );
  }
});

type Data = Record<string, unknown>;

/** Runs the hook of the whole operation, then the hooks and the check of each field, in the order of Payload. */
async function saveThroughFields(data: Data, operation: "create" | "update" = "create"): Promise<Data> {
  let args = { data: { ...data } };

  for (const hook of (Discounts.hooks?.beforeOperation ?? []) as unknown as ((arg: object) => unknown)[]) {
    args = (await hook({ args, operation }) as typeof args | undefined) ?? args;
  }
  for (const field of Discounts.fields) {
    if (!("name" in field) || !("hooks" in field) || !(field.name in args.data)) continue;
    const req = { i18n: { language: "fa" }, payload: { config: {} }, t: (key: string) => key };

    for (const hook of (field.hooks?.beforeValidate ?? []) as ((arg: object) => unknown)[]) {
      args.data[field.name] = await hook({
        data: args.data,
        field,
        operation,
        path: [field.name],
        req,
        siblingData: args.data,
        value: args.data[field.name],
      });
    }
    if (field.type !== "number") continue;
    const validate = field.validate as ((value: unknown, options: object) => unknown) | undefined;
    const answer = await validate?.(args.data[field.name], { ...field, data: args.data, event: "submit", operation, req, siblingData: args.data });

    if (typeof answer === "string") throw new ValidationError({ errors: [{ message: answer, path: field.name }] });
  }

  return args.data;
}

// What payload-fields keeps in the form for an amount that it cannot read.
const UNREADABLE = "ناخوانا";
const percentage = { ...wholeDay, basisPoints: 1500, fixedAmount: null, kind: "percentage", maxDiscount: null };
const fixed = { ...wholeDay, basisPoints: null, fixedAmount: 50_000, kind: "fixed", maxDiscount: null };

test("what was typed for the other kind does not refuse a code, because its box is no longer on the page", async () => {
  const leftOvers: [Data, Data][] = [
    [fixed, { basisPoints: 5_000_000 }],
    [fixed, { basisPoints: 0 }],
    [fixed, { basisPoints: UNREADABLE }],
    [fixed, { maxDiscount: UNREADABLE }],
    [percentage, { fixedAmount: UNREADABLE }],
  ];

  for (const operation of ["create", "update"] as const) {
    for (const [data, left] of leftOvers) {
      assert.deepEqual(await saveThroughFields({ ...data, ...left }, operation), data);
    }
  }
});

test("a wrong entry of the chosen kind is refused at its box", async () => {
  for (const wrong of [{ ...fixed, fixedAmount: UNREADABLE }, { ...percentage, basisPoints: 5_000_000 }, { ...percentage, maxDiscount: UNREADABLE }]) {
    await assert.rejects(saveThroughFields(wrong), ValidationError);
  }
});

test("a save that does not send the kind, or clears it, keeps what it sends", async () => {
  for (const data of [{ fixedAmount: 1000 }, { basisPoints: 1500, maxDiscount: 1000 }, { basisPoints: 1500, kind: null }]) {
    assert.deepEqual(await saveThroughFields(data, "update"), data);
  }
});
