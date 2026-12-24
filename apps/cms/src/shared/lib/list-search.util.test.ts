import assert from "node:assert/strict";
import test from "node:test";

import { listSearchFields, searchWhere, searchWords } from "./list-search.util";

const typed: [text: string, words: string[]][] = [
  // A whole mobile number, in every form people write it.
  ["۰۹۱۲ ۱۲۳ ۴۵۶۷", ["9121234567"]],
  ["+98912 123 4567", ["9121234567"]],
  ["00989121234567", ["9121234567"]],
  ["0912-123-4567", ["9121234567"]],
  ["0912–123–4567", ["9121234567"]],
  ["0912—123—4567", ["9121234567"]],
  ["0912.123.4567", ["9121234567"]],
  ["(0912) 123 4567", ["9121234567"]],
  ["989121234567", ["9121234567"]],
  ["9121234567", ["9121234567"]],
  // The start of one.
  ["0912", ["912"]],
  ["+98912", ["912"]],
  ["912", ["912"]],
  // Too short: the single digit that is left would match every mobile number.
  ["09", ["09"]],
  ["+989", ["+989"]],
  ["00989", ["00989"]],
  ["091", ["091"]],
  // Names, numbers of orders, and both together.
  ["09121234567 احمدی", ["9121234567", "احمدی"]],
  ["مریم 0912-123-4567", ["مریم", "9121234567"]],
  ["مریم ۰۹۱۲.۱۲۳.۴۵۶۷", ["مریم", "9121234567"]],
  ["(0912)123–4567 مریم", ["9121234567", "مریم"]],
  ["مریم 989121234567", ["مریم", "9121234567"]],
  ["مریم +989121234567", ["مریم", "9121234567"]],
  ["مریم%00989121234567", ["مریم", "9121234567"]],
  // The country code after a zero, or typed twice.
  ["0989121234567", ["9121234567"]],
  ["مریم +98989121234567", ["مریم", "9121234567"]],
  [" مریم   احمدی", ["مریم", "احمدی"]],
  ["NXO-۱۰۲۴", ["NXO-1024"]],
  ["مریم%احمدی", ["مریم", "احمدی"]],
  // Long dashes and dots go only from a whole mobile number.
  ["NXO–1024", ["NXO–1024"]],
  ["info@example.com", ["info@example.com"]],
  // Copied from a messenger, with invisible direction marks. The half-space of a name is no such mark.
  ["\u202A+98912 123 4567\u202C", ["9121234567"]],
  ["NXO-1024\u200E", ["NXO-1024"]],
  ["علی\u200Cرضا", ["علی\u200Cرضا"]],
  // Nothing to search.
  ["", []],
  ["   ", []],
  ["%", []],
  ["_ \\", []],
];

for (const [text, words] of typed) {
  test(`searchWords reads ${JSON.stringify(text)} as ${JSON.stringify(words)}`, () => {
    assert.deepEqual(searchWords(text), words);
  });

  // The hook of the lists also reads each word that the start page sends.
  test(`each word of ${JSON.stringify(text)} stays the same when it is read again`, () => {
    for (const word of searchWords(text)) assert.deepEqual(searchWords(word), [word]);
  });
}

test("every word must match at least one search field", () => {
  const group = (word: string) => ({
    or: [{ firstName: { like: word } }, { lastName: { like: word } }, { phone: { like: word } }],
  });

  assert.deepEqual(searchWhere("customers", "مریم احمدی"), { and: [group("مریم"), group("احمدی")] });
});

test("orders are also searched by their buyer and tracking code", () => {
  assert.deepEqual(searchWhere("orders", "۰۹۱۲"), {
    and: [
      {
        or: [
          { number: { like: "912" } },
          { "customerSnapshot.phone": { like: "912" } },
          { "customerSnapshot.firstName": { like: "912" } },
          { "customerSnapshot.lastName": { like: "912" } },
          { trackingCode: { like: "912" } },
        ],
      },
    ],
  });
  assert.deepEqual(listSearchFields["custom-orders"], listSearchFields.orders);
});

test("a text without any word gives no query", () => {
  assert.equal(searchWhere("orders", "%"), null);
  assert.equal(searchWhere("orders", "   "), null);
});
