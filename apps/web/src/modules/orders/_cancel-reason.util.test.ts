import assert from "node:assert/strict";
import test from "node:test";

import { apiContract } from "@repo/contracts/api";

import { cancelReasonError } from "./_cancel-reason.util";

const isAccepted = (reason: string) => apiContract.orders.cancel["~orpc"].inputSchema?.safeParse({ orderId: 7, reason }).success;

test("a reason of three characters is enough, without the spaces around it", () => {
  assert.equal(cancelReasonError("  چه  "), "دلیل لغو را بنویسید (حداقل ۳ نویسه).");
  assert.equal(cancelReasonError("گران"), null);
});

test("the longest reason is the one of the contract", () => {
  assert.equal(cancelReasonError("a".repeat(500)), null);
  assert.equal(isAccepted("a".repeat(500)), true);
  assert.equal(cancelReasonError("a".repeat(501)), "دلیل لغو حداکثر ۵۰۰ نویسه است.");
  assert.equal(isAccepted("a".repeat(501)), false);
});
