import type { UIFieldServerProps } from "payload";

import assert from "node:assert/strict";
import test from "node:test";

import { renderToStaticMarkup } from "react-dom/server";

import { StaffLoginNote } from "./login-note.comp";

const USERNAME = "همکار با این شماره وارد پنل می‌شود. با ۰۹ بنویسید. فقط هنگام ساخت حساب دیده می‌شود.";
const MOBILE = "شماره موبایل بعد از ساخت حساب نمایش داده نمی‌شود.";
const PASSWORD = "رمز تازه را خودتان به همکار بگویید.";

const cases = [
  { id: undefined, shown: [USERNAME, PASSWORD], what: "a new colleague" },
  { id: 2, shown: [MOBILE, PASSWORD], what: "another colleague" },
  { id: 1, shown: [MOBILE], what: "the own account" },
  // The page of an account can hand its id over as text.
  { id: "1", shown: [MOBILE], what: "the own account, with its id as text" },
];

for (const { id, shown, what } of cases) {
  void test(`the page of ${what} says what to know about the login`, () => {
    const html = renderToStaticMarkup(
      <StaffLoginNote {...({ id, user: { id: 1 } } as unknown as UIFieldServerProps)} />,
    );

    assert.deepEqual([USERNAME, MOBILE, PASSWORD].filter((text) => html.includes(text)), shown);
  });
}
