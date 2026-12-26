import type { Field } from "payload";

import assert from "node:assert/strict";
import test from "node:test";

import { mapFields } from "./_map-fields.util";

const fields: Field[] = [
  { name: "title", type: "text" },
  { type: "row", fields: [{ name: "a", type: "text" }] },
  { name: "tax", type: "group", fields: [{ name: "rate", type: "number" }] },
  { name: "rows", type: "array", fields: [{ name: "b", type: "text" }] },
  {
    type: "tabs",
    tabs: [
      { label: "Unnamed", fields: [{ name: "c", type: "text" }] },
      { name: "meta", fields: [{ name: "d", type: "text" }] },
    ],
  },
];

test("visits a container before its children, with dotted paths", () => {
  const paths: string[] = [];

  mapFields(fields, (field, path) => {
    paths.push(path);

    return field;
  });

  assert.deepEqual(paths, ["title", "", "a", "tax", "tax.rate", "rows", "rows.b", "", "c", "meta.d"]);
});

test("walks the children of the field that visit returned", () => {
  const paths: string[] = [];
  const mapped = mapFields(fields, (field, path) => {
    paths.push(path);

    return path === "tax" ? { name: "tax", type: "group", fields: [{ name: "included", type: "checkbox" }] } : field;
  });

  assert.ok(paths.includes("tax.included"));
  assert.ok(!paths.includes("tax.rate"));
  assert.deepEqual(mapped[2], { name: "tax", type: "group", fields: [{ name: "included", type: "checkbox" }] });
});

test("returns the visited fields at every depth and does not change its input", () => {
  const before = structuredClone(fields);
  const mapped = mapFields(fields, (field) => (field.type === "text" ? { ...field, label: "نام" } : field));

  assert.deepEqual(fields, before);
  assert.deepEqual(mapped, [
    { name: "title", type: "text", label: "نام" },
    { type: "row", fields: [{ name: "a", type: "text", label: "نام" }] },
    { name: "tax", type: "group", fields: [{ name: "rate", type: "number" }] },
    { name: "rows", type: "array", fields: [{ name: "b", type: "text", label: "نام" }] },
    {
      type: "tabs",
      tabs: [
        { label: "Unnamed", fields: [{ name: "c", type: "text", label: "نام" }] },
        { name: "meta", fields: [{ name: "d", type: "text", label: "نام" }] },
      ],
    },
  ]);
});
