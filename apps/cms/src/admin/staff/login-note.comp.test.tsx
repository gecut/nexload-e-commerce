import type { UIFieldServerProps } from "payload";

import assert from "node:assert/strict";
import test from "node:test";

import { renderToStaticMarkup } from "react-dom/server";

import { StaffLoginNote } from "./login-note.comp";

const USERNAME = "همکار با این شماره وارد پنل می‌شود. با ۰۹ بنویسید. فقط هنگام ساخت حساب دیده می‌شود.";
const MOBILE = "شماره موبایل بعد از ساخت حساب نمایش داده نمی‌شود.";
const MOBILE_TO_SAVE = "برای ذخیره، شماره موبایل خودتان را وارد کنید. شماره موبایل حساب شما عوض نمی‌شود.";
const PASSWORD = "رمز تازه را خودتان به همکار بگویید.";

const admin = { collection: "staff", id: 1, role: "admin", status: "active" };
const employee = { ...admin, role: "employee" };

const cases = [
  { id: undefined, shown: [USERNAME, PASSWORD], user: admin, what: "a new colleague" },
  { id: 2, shown: [MOBILE, PASSWORD], user: admin, what: "another colleague" },
  { id: 1, shown: [MOBILE], user: admin, what: "the own account of an admin" },
  // Payload draws the mobile there, empty and required.
  { id: 1, shown: [MOBILE_TO_SAVE], user: employee, what: "the own account of an employee" },
  // The page of an account can hand its id over as text.
  { id: "1", shown: [MOBILE], user: admin, what: "the own account, with its id as text" },
];

for (const { id, shown, user, what } of cases) {
  void test(`the page of ${what} says what to know about the login`, () => {
    const html = renderToStaticMarkup(<StaffLoginNote {...({ id, user } as unknown as UIFieldServerProps)} />);

    assert.deepEqual(
      [USERNAME, MOBILE, MOBILE_TO_SAVE, PASSWORD].filter((text) => html.includes(text)),
      shown,
    );
  });
}
