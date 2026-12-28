import type { ReactNode } from "react";

import assert from "node:assert/strict";
import test from "node:test";

import { shopIdentity } from "@repo/schema/content/shop-identity";
import { renderToStaticMarkup } from "react-dom/server";

import { BrandLoginHeader, BrandLoginHelp } from "./login-header.comp";
import { BrandLogo } from "./logo.comp";

const textOf = (node: ReactNode) => renderToStaticMarkup(node).replace(/<[^>]*>/gu, "");

void test("the login page has one heading and one hint", () => {
  const html = renderToStaticMarkup(<BrandLoginHeader />);

  assert.deepEqual(html.match(/<h1[^>]*>[^<]*<\/h1>/gu)?.map((heading) => heading.replace(/<[^>]*>/gu, "")), [
    "ورود به پنل مدیریت",
  ]);
  assert.equal(textOf(<BrandLoginHeader />), "ورود به پنل مدیریتبا شماره موبایل و رمز خودتان وارد شوید.");
});

void test("who forgot the password is sent to the manager, without a link", () => {
  assert.equal(textOf(<BrandLoginHelp />), "رمز را فراموش کرده‌اید؟ به مدیر فروشگاه بگویید.");
  assert.doesNotMatch(renderToStaticMarkup(<BrandLoginHelp />), /<a /u);
});

void test("the logo is the shop's name once, without a second line", () => {
  assert.equal(textOf(<BrandLogo />), shopIdentity.name);
});
