import assert from "node:assert/strict";
import test from "node:test";

import { apiContract } from "@repo/contracts/api";

import { customerNameError } from "./customer-name.util";

const long = "ا".repeat(101);

const cases: ReadonlyArray<readonly [firstName: string, lastName: string, expected: null | string]> = [
  ["علی", "محمدی", null],
  [` ${"ا".repeat(100)} `, "ا".repeat(100), null],
  ["", "محمدی", "نام و نام خانوادگی را وارد کنید."],
  ["علی", "  ", "نام و نام خانوادگی را وارد کنید."],
  [long, "محمدی", "نام و نام خانوادگی هر کدام حداکثر ۱۰۰ نویسه است."],
  ["علی", long, "نام و نام خانوادگی هر کدام حداکثر ۱۰۰ نویسه است."],
];

test("a name is refused here exactly when the shop would refuse it", () => {
  for (const [firstName, lastName, expected] of cases) {
    assert.equal(customerNameError(firstName, lastName), expected);
    for (const procedure of [apiContract.customers.completeProfile, apiContract.customers.updateProfile])
      assert.equal(procedure["~orpc"].inputSchema?.safeParse({ firstName, lastName }).success, expected === null);
  }
});
