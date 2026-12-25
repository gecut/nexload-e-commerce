import assert from "node:assert/strict";
import test from "node:test";

import { APIError, type Field, type FieldHook, type PayloadRequest, ValidationError } from "payload";
import { z } from "zod";

import { nameInvalidFields, persianIssueMessage, UNNAMED_FIELD } from "./_validation-messages.util";

const LOCALE_ANSWERS = "the locale answers";

function messageOf(schema: z.ZodType, value: unknown): string | undefined {
  return schema.safeParse(value, { error: persianIssueMessage }).error?.issues[0]?.message;
}

test("every row of the copy file has its sentence", () => {
  const cases: [name: string, schema: z.ZodType, value: unknown, message: string][] = [
    ["empty", z.string(), undefined, "«این بخش» خالی است. آن را پر کنید."],
    ["not a number", z.number(), Number.NaN, "«این بخش» باید عدد باشد؛ مثلاً ۱۲."],
    ["decimal", z.int(), 1.5, "«این بخش» را بدون اعشار وارد کنید."],
    ["small number", z.number().min(1), 0, "«این بخش» باید ۱ یا بیشتر باشد."],
    ["big number", z.number().max(10_000), 10_100, "«این بخش» باید ۱۰٬۰۰۰ یا کمتر باشد."],
    ["short text", z.string().min(3), "کد", "«این بخش» کوتاه است. حداقل ۳ حرف بنویسید."],
    ["long text", z.string().max(3), "abcd", "«این بخش» بلند است. حداکثر ۳ حرف بنویسید."],
    ["wrong date", z.iso.datetime(), "x", "«این بخش» تاریخ درستی نیست. مثلاً ۱۴۰۵/۱۰/۳۰ بنویسید."],
    ["wrong form", z.string().regex(/^a/u), "b", "«این بخش» درست نوشته نشده است. دوباره بررسی کنید."],
    ["wrong email", z.email(), "x", "ایمیل درست نوشته نشده است؛ مثلاً name@example.com."],
    ["wrong link", z.url(), "x", "لینک را کامل وارد کنید؛ با \u200Ehttps://\u200E شروع می‌شود."],
    ["wrong option", z.enum(["a", "b"]), "c", "برای «این بخش» یکی از گزینه‌ها را انتخاب کنید."],
    ["few items", z.array(z.string()).min(2), ["a"], "به «این بخش» حداقل ۲ مورد اضافه کنید."],
  ];

  for (const [name, schema, value, message] of cases) {
    assert.equal(messageOf(schema, value), message, name);
  }
});

test("null, a missing value and an empty text are all empty", () => {
  const empty = "«این بخش» خالی است. آن را پر کنید.";

  assert.equal(messageOf(z.number(), null), empty);
  assert.equal(messageOf(z.boolean(), undefined), empty);
  assert.equal(messageOf(z.string().trim().min(1), "  "), empty);
});

test("a day without a time and a text instead of a number have the sentence of their kind", () => {
  assert.equal(messageOf(z.iso.date(), "x"), "«این بخش» تاریخ درستی نیست. مثلاً ۱۴۰۵/۱۰/۳۰ بنویسید.");
  assert.equal(messageOf(z.int(), "abc"), "«این بخش» باید عدد باشد؛ مثلاً ۱۲.");
  assert.equal(messageOf(z.uuid(), "x"), "«این بخش» درست نوشته نشده است. دوباره بررسی کنید.");
});

test("what has no row is left to the locale", () => {
  const cases: [name: string, schema: z.ZodType, value: unknown][] = [
    ["exclusive lower bound", z.number().positive(), 0],
    ["exclusive upper bound", z.number().lt(5), 5],
    ["too many items", z.array(z.string()).max(1), ["a", "b"]],
    ["another type", z.string(), 5],
    ["another code", z.number().multipleOf(5), 3],
  ];

  for (const [name, schema, value] of cases) {
    const { error } = schema.safeParse(value, { error: (issue) => persianIssueMessage(issue) ?? LOCALE_ANSWERS });

    assert.equal(error?.issues[0]?.message, LOCALE_ANSWERS, name);
  }
});

const req = {
  i18n: { language: "fa" },
  t: (key: string) => (key === "general:createdAt" ? "تاریخ ایجاد" : "فیلد زیر نامعتبر است:"),
} as unknown as PayloadRequest;

const refuse = (...paths: string[]): FieldHook => () => {
  throw new ValidationError({ errors: paths.map((path) => ({ message: `${UNNAMED_FIELD} بد است.`, path })) });
};

async function refusalOf(field: Field): Promise<unknown> {
  const [named] = nameInvalidFields([field]);
  const hook = named && "hooks" in named ? named.hooks?.beforeValidate?.[0] : undefined;

  assert.ok(hook);

  try {
    await hook({ req } as Parameters<FieldHook>[0]);
  }
  catch (error) {
    return error;
  }

  return undefined;
}

async function errorsOf(field: Field) {
  const refusal = await refusalOf(field);

  assert.ok(refusal instanceof ValidationError);

  return refusal.data.errors;
}

test("a label is a text, an object with a Persian text, or a function", async () => {
  for (const label of ["عنوان", { en: "Title", fa: "عنوان" }]) {
    const errors = await errorsOf({ hooks: { beforeValidate: [refuse("title")] }, label, name: "title", type: "text" });

    assert.deepEqual(errors, [{ label: "عنوان", message: "«عنوان» بد است.", path: "title" }]);
  }

  const [created] = await errorsOf({
    hooks: { beforeValidate: [refuse("createdAt")] },
    label: ({ t }) => t("general:createdAt"),
    name: "createdAt",
    type: "date",
  });

  assert.equal(created?.message, "«تاریخ ایجاد» بد است.");
});

test("without a label the sentence stays as it is", async () => {
  const [error] = await errorsOf({ hooks: { beforeValidate: [refuse("title")] }, name: "title", type: "text" });

  assert.equal(error?.message, "«این بخش» بد است.");
});

test("only the first error of a path is kept", async () => {
  const errors = await errorsOf({
    hooks: { beforeValidate: [refuse("title", "title", "title")] }, label: "عنوان", name: "title", type: "text",
  });

  assert.equal(errors.length, 1);
});

test("every other error passes unchanged", async () => {
  const failure = new APIError("busy", 503);
  const refusal = await refusalOf({
    hooks: { beforeValidate: [() => { throw failure; }] }, label: "عنوان", name: "title", type: "text",
  });

  assert.equal(refusal, failure);
});

test("a hook that accepts the value gives its result", async () => {
  const [named] = nameInvalidFields([
    { hooks: { beforeValidate: [({ value }) => `${value}!`] }, label: "عنوان", name: "title", type: "text" },
  ]);
  const hook = named && "hooks" in named ? named.hooks?.beforeValidate?.[0] : undefined;

  assert.equal(await hook?.({ req, value: "سلام" } as Parameters<FieldHook>[0]), "سلام!");
});
