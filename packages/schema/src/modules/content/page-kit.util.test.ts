import type { z } from "zod";

import assert from "node:assert/strict";
import test from "node:test";

import { limitedText, limitedTextarea } from "./page-kit.util";

// Compile-time guard: assigning a nullable type to `string` fails `tsc`.
function acceptString(_value: string,): void {}

function inferred<T extends z.ZodType>(_schema: T,): z.infer<T> {
  return undefined as z.infer<T>;
}

test("a required limited text infers a non-nullable string", () => {
  const schema = limitedText(10, { label: "عنوان", required: true, },).schema;

  acceptString(inferred(schema,),);
  assert.equal(schema.safeParse(null,).success, false,);
});

test("a required limited textarea infers a non-nullable string", () => {
  const schema = limitedTextarea(10, { label: "توضیح", required: true, },).schema;

  acceptString(inferred(schema,),);
  assert.equal(schema.safeParse(null,).success, false,);
});

test("an optional limited text accepts null", () => {
  assert.equal(limitedText(10, { label: "عنوان", },).schema.safeParse(null,).success, true,);
});

test("a limited text without options accepts null", () => {
  assert.equal(limitedText(10,).schema.safeParse(null,).success, true,);
});
