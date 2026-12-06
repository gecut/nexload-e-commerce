import assert from "node:assert/strict";
import test from "node:test";

import { ltrTextField } from "./ltr-text.util";

test("ltrTextField with a pattern rejects a value that does not match", () => {
  const { schema, } = ltrTextField({ pattern: /^[a-z0-9]+$/, });

  assert.throws(() => schema.parse("ab cd"));
});

test("ltrTextField with a pattern accepts a value that matches", () => {
  const { schema, } = ltrTextField({ pattern: /^[a-z0-9]+$/, });

  assert.equal(schema.parse("abc123"), "abc123");
});

test("ltrTextField with a pattern reports the pattern message", () => {
  const { schema, } = ltrTextField({ pattern: /^[a-z0-9]+$/, patternMessage: "فقط حروف کوچک و رقم", });
  const result = schema.safeParse("ab cd");

  assert.equal(result.success ? undefined : result.error.issues[0]?.message, "فقط حروف کوچک و رقم");
});

test("ltrTextField nullable maps an empty string to null", () => {
  assert.equal(ltrTextField({ nullable: true, }).schema.parse(""), null);
});

test("ltrTextField nullable maps whitespace to null", () => {
  assert.equal(ltrTextField({ nullable: true, }).schema.parse("   "), null);
});

test("ltrTextField nullable keeps null as null", () => {
  assert.equal(ltrTextField({ nullable: true, }).schema.parse(null), null);
});

test("ltrTextField nullable trims a value", () => {
  assert.equal(ltrTextField({ nullable: true, }).schema.parse(" abc "), "abc");
});

test("ltrTextField non-nullable rejects an empty string", () => {
  assert.throws(() => ltrTextField().schema.parse(""));
});

test("ltrTextField non-nullable rejects whitespace", () => {
  assert.throws(() => ltrTextField().schema.parse("   "));
});
