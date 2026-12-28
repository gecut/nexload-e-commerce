import assert from "node:assert/strict";
import test from "node:test";

import { AppRouterContext } from "next/dist/shared/lib/app-router-context.shared-runtime";
import { renderToStaticMarkup } from "react-dom/server";

import type { ProfileOverviewData } from "./profile.types";

import { ProfileOverview } from "./overview.page.client";

// Literal fixture with only the fields the overview renders; the cast stands in for the full contract output.
const overview = {
  addressCount: 1,
  latestOrder: null,
  unreadCount: 0,
  user: { displayName: "مریم رضایی", hasPassword: true, phone: "+989120000000" },
  wishlistCount: 1,
} as unknown as ProfileOverviewData;

const router = {
  back: () => {},
  bfcacheId: "0",
  forward: () => {},
  prefetch: () => {},
  push: () => {},
  refresh: () => {},
  replace: () => {},
};

test("the two half-width cards share a row and the name form spans the row below them", () => {
  const html = renderToStaticMarkup(
    <AppRouterContext.Provider value={router}>
      <ProfileOverview initial={overview} />
    </AppRouterContext.Provider>,
  );
  const quickAccess = html.indexOf("دسترسی سریع");
  const wishlist = html.indexOf("مشاهده فهرست علاقه‌مندی‌ها");
  const nameForm = html.indexOf("ویرایش نام");

  assert.ok(quickAccess < wishlist, "quick access comes first");
  assert.ok(wishlist < nameForm, "the wishlist card fills the second half of the first row");
});

test("the wishlist link is a control tall", () => {
  const html = renderToStaticMarkup(
    <AppRouterContext.Provider value={router}>
      <ProfileOverview initial={overview} />
    </AppRouterContext.Provider>,
  );
  const link = /<a class="([^"]*)" href="\/profile\/wish-list"/.exec(html)?.[1] ?? "";

  assert.match(link, /\bmin-h-control-sm\b/);
});

function render(user: Partial<ProfileOverviewData["user"]>) {
  return renderToStaticMarkup(
    <AppRouterContext.Provider value={router}>
      <ProfileOverview initial={{ ...overview, user: { ...overview.user, ...user } }} />
    </AppRouterContext.Provider>,
  );
}

test("the security cards offer a change of the phone and the password, and a first password when there is none", () => {
  assert.match(render({ hasPassword: true }), /تغییر شماره[\s\S]*تغییر رمز/);
  assert.match(render({ hasPassword: false }), /تغییر شماره[\s\S]*تعیین رمز/);
});

test("the security cards ask for nothing until one is opened", () => {
  assert.doesNotMatch(render({}), /type="password"/);
});
