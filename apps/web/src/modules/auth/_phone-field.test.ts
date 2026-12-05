import assert from "node:assert/strict";
import test from "node:test";

import { isAuthMobile, sanitizePhoneNumber } from "./_phone-field";

// `PhoneField` is controlled: it passes `sanitizePhoneNumber(raw)` to
// `onChange`, and the parent stores that string and feeds it back as `value`.
// The stored value and the displayed value are therefore the same string.
const cases: ReadonlyArray<readonly [input: string, expected: string]> = [
  ["", ""],
  ["0", "0"],
  ["9", "9"],
  ["98", "98"],
  ["912", "912"],
  ["0912", "0912"],
  ["۰۹۱۲۱۲۳", "0912123"],
  ["٠٩١٢", "0912"],
  ["+98912", "0912"],
  ["989121234567", "09121234567"],
  ["00989121234567", "09121234567"],
  ["0912 123 4567", "09121234567"],
  ["09121234567", "09121234567"],
  ["091212345678999", "09121234567"],
  ["09a12b", "0912"],
  ["۰۹۱۲abc٣٤٥", "0912345"],
];

for (const [input, expected] of cases) {
  test(`sanitizePhoneNumber(${JSON.stringify(input)}) keeps the partial-input value`, () => {
    assert.equal(sanitizePhoneNumber(input), expected);
  });
}

const mobileCases: ReadonlyArray<readonly [input: string, expected: boolean]> =
  [
    ["09123456789", true],
    ["۰۹۱۲۳۴۵۶۷۸۹", true],
    ["+989123456789", true],
    ["0912345678", false],
    ["02112345678", false],
    ["", false],
  ];

for (const [input, expected] of mobileCases) {
  test(`isAuthMobile(${JSON.stringify(input)}) is ${expected}`, () => {
    assert.equal(isAuthMobile(input), expected);
  });
}
