import type { FormState } from "payload";

import assert from "node:assert/strict";
import test from "node:test";

import { storedChanges } from "./_stored-changes.util";

const untouched = (value: unknown) => ({ initialValue: value, value });

test("what a deed has written comes into the form, also as nothing", () => {
  const fields: FormState = {
    moderatedAt: untouched(null),
    moderatedBy: untouched(3),
    status: untouched("pending"),
    title: untouched("کلاه خوب"),
  };
  const stored = { moderatedAt: "2026-12-25T08:00:00.000Z", moderatedBy: null, status: "approved", title: "کلاه خوب" };

  assert.deepEqual(storedChanges(fields, stored), [
    { path: "moderatedAt", value: "2026-12-25T08:00:00.000Z" },
    { path: "moderatedBy", value: null },
    { path: "status", value: "approved" },
  ]);
});

test("a field that the person has changed keeps its text", () => {
  const fields: FormState = {
    body: { initialValue: "متن", value: "" },
    title: { initialValue: null, value: "تایپ‌شده" },
  };

  assert.deepEqual(storedChanges(fields, { body: "متن تازه", title: "عنوان تازه" }), []);
});

test("an empty box and nothing are the same", () => {
  const fields: FormState = { note: { initialValue: null, value: "" }, title: untouched(undefined) };

  assert.deepEqual(storedChanges(fields, { note: null, title: null }), []);
  assert.deepEqual(storedChanges(fields, { note: "تازه", title: null }), [{ path: "note", value: "تازه" }]);
});

test("a field of a group is found by its path", () => {
  const fields: FormState = { "shippingMethodSnapshot.price": untouched(10) };

  assert.deepEqual(storedChanges(fields, { shippingMethodSnapshot: { price: 20 } }), [
    { path: "shippingMethodSnapshot.price", value: 20 },
  ]);
  assert.deepEqual(storedChanges(fields, { shippingMethodSnapshot: null }), []);
});

test("rows, objects and what the server did not send stay as they are", () => {
  const fields: FormState = {
    items: { initialValue: 1, rows: [{ id: "a" }], value: 1 },
    "items.0.quantity": untouched(1),
    secret: untouched("x"),
    snapshot: untouched({ a: 1 }),
  };

  assert.deepEqual(storedChanges(fields, { items: [{ quantity: 5 }], snapshot: { a: 2 } }), []);
});
