import assert from "node:assert/strict";
import test from "node:test";

import { deploymentUrlSchema } from "./_deployment-url.util";

const LOCAL = "http://localhost:3002/rpc/payments/result";

test("an enforced deployment URL is required", () => {
  assert.equal(deploymentUrlSchema(true, LOCAL).safeParse(undefined).success, false);
  assert.equal(deploymentUrlSchema(true, LOCAL).safeParse("").success, false);
});
test("an enforced deployment URL must be a URL", () => {
  assert.equal(deploymentUrlSchema(true, LOCAL).safeParse("shop.example/result").success, false);
  assert.equal(deploymentUrlSchema(true, LOCAL).parse("https://api.shop.example/rpc/payments/result"), "https://api.shop.example/rpc/payments/result");
});
test("a relaxed deployment URL falls back to the local default and still rejects a non-URL", () => {
  assert.equal(deploymentUrlSchema(false, LOCAL).parse(undefined), LOCAL);
  assert.equal(deploymentUrlSchema(false, LOCAL).safeParse("not a url").success, false);
});
