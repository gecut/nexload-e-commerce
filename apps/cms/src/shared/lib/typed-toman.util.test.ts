import assert from "node:assert/strict";
import test from "node:test";

import { parseTypedToman } from "./typed-toman.util";

void test("a typed amount is read as people write it", () => {
  const cases: [string, number | null][] = [
    ["125000", 125_000],
    [" ۱۲۵۰۰۰ ", 125_000],
    ["۱۲۵٬۰۰۰", 125_000],
    ["125,000", 125_000],
    ["۱۲۵،۰۰۰", 125_000],
    ["125 000", 125_000],
    ["-۱۲۵۰۰۰", -125_000],
    ["۱۲۵٬۰۰۰-", -125_000],
    ["- 125000", -125_000],
    ["\u2212125000", -125_000],
    ["\u200E-125000", -125_000],
    ["", null],
    ["  ", null],
    ["-", null],
    ["0", null],
    ["۰", null],
    ["-0", null],
    ["125هزار", null],
    ["-125000-", null],
    ["125.5", null],
    ["1,250٬000", 1_250_000],
    ["12 500", 12_500],
    ["125,5", null],
    ["۱۲۵،۵", null],
    ["1,25", null],
    ["12,5000", null],
    ["1250,000", null],
    ["125,,000", null],
    [",125", null],
    ["۱۲۵/۰۰۰", null],
    ["99999999999999999999", null],
  ];

  for (const [typed, amount] of cases) assert.equal(parseTypedToman(typed), amount, JSON.stringify(typed));
});
