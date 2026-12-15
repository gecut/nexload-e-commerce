import assert from "node:assert/strict";
import test from "node:test";

import { callbackPathPattern, resultPath } from "./_route-path.util";

test("the default callback URL gives the zibal callback route with its attempt id", () => {
  const pattern = callbackPathPattern("http://localhost:3002/rpc/payments/callback/zibal");

  assert.equal(pattern.exec("/rpc/payments/callback/zibal/42")?.[1], "42");
  assert.equal(pattern.exec("/rpc/payments/callback/zibal/abc"), null);
  assert.equal(pattern.exec("/rpc/payments/callback/zibal"), null);
  assert.equal(pattern.exec("/rpc/payments/callback/zibal/1234567890123"), null);
});

test("a non-default callback URL gives its own route, with its path matched literally", () => {
  const pattern = callbackPathPattern("https://api.shop.test/pay.v2/return/");

  assert.equal(pattern.exec("/pay.v2/return/7")?.[1], "7");
  assert.equal(pattern.exec("/payXv2/return/7"), null);
  assert.equal(pattern.exec("/rpc/payments/callback/zibal/7"), null);
});

test("a hyphenated callback path builds and matches", () => {
  const pattern = callbackPathPattern("https://a.test/rpc/pay-return/zibal");

  assert.equal(pattern.exec("/rpc/pay-return/zibal/42")?.[1], "42");
  assert.equal(pattern.exec("/rpc/pay-return/zibal/x"), null);
});

test("the result path is the result URL's path", () => {
  assert.equal(resultPath("http://localhost:3002/rpc/payments/result"), "/rpc/payments/result");
  assert.equal(resultPath("https://api.shop.test/pay/done?x=1"), "/pay/done");
  assert.equal(resultPath("https://a.test/rpc/pay-return/result"), "/rpc/pay-return/result");
});
