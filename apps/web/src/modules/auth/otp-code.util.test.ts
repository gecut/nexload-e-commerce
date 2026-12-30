import assert from "node:assert/strict";
import test from "node:test";

import { sanitizeOtpCode } from "./otp-code.util";

const cases: ReadonlyArray<readonly [input: string, expected: string]> = [
  ["", ""],
  ["123456", "123456"],
  ["۱۲۳۴۵۶", "123456"],
  ["١٢٣", "123"],
  ["12 3-4a", "1234"],
];

for (const [input, expected] of cases) {
  test(`the code field keeps ${JSON.stringify(expected)} of ${JSON.stringify(input)}`, () => {
    assert.equal(sanitizeOtpCode(input), expected);
  });
}
