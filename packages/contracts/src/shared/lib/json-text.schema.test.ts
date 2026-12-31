import assert from "node:assert/strict";
import test from "node:test";

import * as z from "zod";

import { jsonText } from "./json-text.schema";

const schema = jsonText(z.object({ quantity: z.number().int(), }));

test("JSON text is decoded and checked against the schema", () => {
  assert.deepEqual(schema.parse("{\"quantity\":2}"), { quantity: 2, });
  assert.equal(schema.safeParse("{\"quantity\":\"2\"}").success, false);
});

test("text that is not JSON is an input issue, not a failure", () => {
  assert.equal(schema.safeParse("{quantity").error?.issues[0]?.code, "invalid_format");
});
