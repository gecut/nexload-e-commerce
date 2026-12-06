import assert from "node:assert/strict";
import test from "node:test";

import { isEmptyRichText } from "./managed-global.service";

function paragraphRoot(text: string,): unknown {
  return {
    root: {
      children: [{ children: [{ text, type: "text", },], type: "paragraph", },],
      type: "root",
    },
  };
}

test("null rich text is empty", () => {
  assert.equal(isEmptyRichText(null,), true,);
});

test("a root without children is empty", () => {
  assert.equal(isEmptyRichText({ root: { children: [], }, },), true,);
});

test("a paragraph holding only whitespace is empty", () => {
  assert.equal(isEmptyRichText(paragraphRoot("  ",),), true,);
});

test("a paragraph holding text is not empty", () => {
  assert.equal(isEmptyRichText(paragraphRoot("متن",),), false,);
});
