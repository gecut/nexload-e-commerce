import type { TextField } from "payload";

import assert from "node:assert/strict";
import test from "node:test";

import { defineEntity } from "@nexload-sdk/payload-schema";
import { payloadFields } from "@nexload-sdk/payload-schema/payload";
import { toSearchIndexText } from "@nexload-sdk/persian/text";

import { searchKeyFromField } from "./search-key.util";

type HookArgs = {
  operation: "create" | "update"
  originalDoc?: Record<string, unknown>
  siblingData: Record<string, unknown>
};
type Hook = (args: HookArgs) => unknown;

function compileSearchKey () {
  const entity = defineEntity({
    name: "SearchKeyProbe",
    fields: { searchKey: searchKeyFromField("title"), },
  });
  const compiled = payloadFields(entity).field("searchKey");

  assert.equal(compiled.type, "text");

  return compiled as TextField;
}

function runBeforeChange (
  siblingData: Record<string, unknown>,
  options: Partial<Omit<HookArgs, "siblingData">> = {}
) {
  const payload = compileSearchKey();
  const [hook] = (payload.hooks?.beforeChange ?? []) as unknown as Hook[];

  assert.ok(hook, "beforeChange hook is missing");

  return hook({ operation: "create", ...options, siblingData, });
}

test("searchKeyFromField computes the key from the source field", () => {
  const title = "كلاه نقاب‌دار ي";
  const key = runBeforeChange({ title, });

  assert.equal(key, toSearchIndexText(title));
  assert.match(String(key), /نقابدار/u);
  assert.doesNotMatch(String(key), /[ك‌]|ي/u);
});

test("a missing source on create gives an empty key", () => {
  assert.equal(runBeforeChange({}, { operation: "create", }), "");
});

test("a partial update recomputes the key from the original document", () => {
  assert.equal(
    runBeforeChange({}, { operation: "update", originalDoc: { title: "كلاه", }, }),
    toSearchIndexText("كلاه")
  );
});

test("a partial update without an original document keeps the stored key", () => {
  assert.equal(runBeforeChange({}, { operation: "update", }), undefined);
});

test("the field is hidden and indexed", () => {
  const payload = compileSearchKey();

  assert.equal(payload.admin?.hidden, true);
  assert.equal(payload.index, true);
});
