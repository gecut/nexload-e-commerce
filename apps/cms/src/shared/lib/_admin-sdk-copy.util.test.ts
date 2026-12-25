import type { CollectionConfig, Field } from "payload";

import assert from "node:assert/strict";
import test from "node:test";

import type { SdkEntityCopy } from "./_admin-sdk-copy.constants";

import { applySdkCopy } from "./_admin-sdk-copy.util";
import { mapFields } from "./_map-fields.util";

const demo: CollectionConfig = {
  admin: { description: "Everything about demos.", useAsTitle: "title" },
  fields: [
    { admin: { components: { Cell: "@/cell#Cell" }, description: "Shown to buyers." }, label: "Title", name: "title", type: "text" },
    { label: "Status", name: "status", options: [{ label: "Open", value: "open" }, "closed"], type: "select" },
    { fields: [{ label: "Amount", name: "amount", type: "number" }], label: "Price", name: "price", type: "group" },
    {
      fields: [{ admin: { description: "Digits only." }, name: "number", type: "text" }],
      labels: { plural: "Cards", singular: "Card" },
      name: "cards",
      type: "array",
    },
    { hidden: true, label: "Secret", name: "secret", type: "text" },
    { admin: { disabled: true }, label: "Off", name: "off", options: ["a"], type: "select" },
  ],
  labels: { plural: "Demos", singular: "Demo" },
  slug: "demo",
};

const copy: SdkEntityCopy = {
  description: "همه نمونه‌ها.",
  fields: {
    cards: { label: "کارت‌ها", rows: { plural: "کارت‌ها", singular: "کارت" } },
    "cards.number": { description: "فقط عدد.", label: "شماره کارت" },
    price: { label: "قیمت" },
    "price.amount": { label: "مقدار" },
    status: { label: "وضعیت", options: { closed: "بسته", open: "باز" } },
    title: { label: "نام" },
  },
  labels: { plural: "نمونه‌ها", singular: "نمونه" },
};

const withFields = (fields: SdkEntityCopy["fields"]) => ({ demo: { ...copy, fields: { ...copy.fields, ...fields } } });
const withDemoField = (field: Field): CollectionConfig[] => [{ ...demo, fields: [...demo.fields, field] }];

function presentDemo() {
  const [presented] = applySdkCopy([demo], { demo: copy });
  const fields = new Map<string, Field>();

  assert.ok(presented);
  mapFields(presented.fields, (field, path) => {
    fields.set(path, field);

    return field;
  });

  return { fields, presented };
}

test("the page gets its name and its help, and keeps the rest", () => {
  const { presented } = presentDemo();

  assert.deepEqual(presented.labels, { plural: "نمونه‌ها", singular: "نمونه" });
  assert.deepEqual(presented.admin, { description: "همه نمونه‌ها.", useAsTitle: "title" });
});

test("a field gets its texts by its path, inside a group and an array too", () => {
  const { fields } = presentDemo();

  assert.deepEqual(fields.get("price.amount"), { label: "مقدار", name: "amount", type: "number" });
  assert.deepEqual(fields.get("cards.number"), {
    admin: { description: "فقط عدد." },
    label: "شماره کارت",
    name: "number",
    type: "text",
  });
});

test("options get their words and keep their order and values", () => {
  const status = presentDemo().fields.get("status");

  assert.deepEqual(status && "options" in status && status.options, [
    { label: "باز", value: "open" },
    { label: "بسته", value: "closed" },
  ]);
});

test("the rows of an array get their names", () => {
  const cards = presentDemo().fields.get("cards");

  assert.deepEqual(cards && "labels" in cards && cards.labels, { plural: "کارت‌ها", singular: "کارت" });
});

test("a field without a help text in the copy loses the English one and keeps its components", () => {
  assert.deepEqual(presentDemo().fields.get("title"), {
    admin: { components: { Cell: "@/cell#Cell" } },
    label: "نام",
    name: "title",
    type: "text",
  });
});

test("a collection without an entry comes back as the same object, and the input is unchanged", () => {
  const other: CollectionConfig = { fields: [{ name: "a", type: "text" }], slug: "other" };
  const before = structuredClone(demo);

  assert.equal(applySdkCopy([other, demo], { demo: copy })[0], other);
  assert.deepEqual(demo, before);
});

test("a text for something that is not there stops the load", () => {
  assert.throws(() => applySdkCopy([demo], { x: copy }), { message: 'sdk copy: unknown collection "x"' });
  assert.throws(() => applySdkCopy([demo], withFields({ x: { label: "ناشناس" } })), {
    message: 'sdk copy "demo": unknown field "x"',
  });
  assert.throws(
    () => applySdkCopy([demo], withFields({ status: { label: "وضعیت", options: { closed: "بسته", open: "باز", y: "ناشناس" } } })),
    { message: 'sdk copy "demo": unknown option "y" of "status"' },
  );
  assert.throws(() => applySdkCopy([demo], withFields({ title: { label: "نام", options: { y: "ناشناس" } } })), {
    message: 'sdk copy "demo": unknown option "y" of "title"',
  });
});

test("something without a text stops the load", () => {
  assert.throws(() => applySdkCopy(withDemoField({ name: "z", type: "text" }), { demo: copy }), {
    message: 'sdk copy "demo": no text for field "z"',
  });
  assert.throws(() => applySdkCopy([demo], withFields({ title: { description: "بدون نام." } })), {
    message: 'sdk copy "demo": no text for field "title"',
  });
  assert.throws(
    () => applySdkCopy(withDemoField({ label: "Kind", name: "kind", options: ["a", "b"], type: "select" }), withFields({
      kind: { label: "نوع", options: { a: "الف" } },
    })),
    { message: 'sdk copy "demo": no text for option "b" of "kind"' },
  );
});

test("a field that is only hidden in the form needs a text, because a list still offers it as a column", () => {
  assert.throws(() => applySdkCopy(withDemoField({ admin: { hidden: true }, name: "z", type: "text" }), { demo: copy }), {
    message: 'sdk copy "demo": no text for field "z"',
  });
});
