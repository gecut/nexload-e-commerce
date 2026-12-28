import assert from "node:assert/strict";
import test from "node:test";

import { cleanAddress, isUntrackedAddress } from "./_analytics-address.util";

const origin = "https://shop.example";
const clean = (address: string) => cleanAddress(address, origin);

test("the query and the hash never leave the browser", () => {
  assert.equal(clean("https://shop.example/auth/verify?phone=09123456789#code"), "/auth/verify");
  assert.equal(clean("/payment/result?outcome=succeeded&orderId=42"), "/payment/result");
  assert.equal(clean("/shop?q=%D8%B9%D9%84%DB%8C&brand=nike"), "/shop");
});

test("an id in the path becomes :id, on the receipt page too", () => {
  assert.equal(clean("/profile/orders/42"), "/profile/orders/:id");
  assert.equal(clean("/profile/orders/42/receipt"), "/profile/orders/:id/receipt");
  assert.equal(clean("/profile/custom-orders/7"), "/profile/custom-orders/:id");
  assert.equal(clean("/profile/orders/NXC-00000042"), "/profile/orders/:id");
  assert.equal(clean("/x/8c4b1c1e-5d0f-4d53-9f0e-0a4a3b1c2d3e"), "/x/:id");
});

test("a token, a phone number or an email typed into the path becomes :id", () => {
  assert.equal(clean("/x/9f86d081884c7d659a2feaa0c55ad015"), "/x/:id");
  assert.equal(clean("/x/v1.eyJhbGciOiJIUzI1NiJ9-Zx_0"), "/x/:id");
  assert.equal(clean("/shop/09123456789"), "/shop/:id");
  assert.equal(clean("/shop/+98%20912%20345%206789"), "/shop/:id");
  assert.equal(clean(`/shop/${encodeURIComponent("۰۹۱۲۳۴۵۶۷۸۹")}`), "/shop/:id");
  assert.equal(clean("/shop/ali-09123456789"), "/shop/:id");
  assert.equal(clean("/ali%40example.com"), "/:id");
  assert.equal(clean("/shop/%E0%A4%A"), "/shop/:id");
});

test("the address of a public page stays readable", () => {
  const persian = `/shop/${encodeURIComponent("کلاه-کپ-نخی-۱۴۰۴")}`;

  assert.equal(clean("/"), "/");
  assert.equal(clean(persian), persian);
  assert.equal(clean("/shop/cap-2024"), "/shop/cap-2024");
  assert.equal(clean("/shop/baseball-cap-cotton-navy-2024-limited"), "/shop/baseball-cap-cotton-navy-2024-limited");
  assert.equal(clean("/shop/c/caps/page/2"), "/shop/c/caps/page/2");
});

test("another site is told only by its origin", () => {
  assert.equal(clean("https://www.google.com/search?q=ali+09123456789"), "https://www.google.com");
  assert.equal(clean("https://t.me/ali_private/12"), "https://t.me");
  assert.equal(clean("android-app://com.example/x"), "");
  assert.equal(clean("https://"), "");
  assert.equal(clean(""), "");
});

test("only the preview of the panel is not tracked", () => {
  assert.equal(isUntrackedAddress("/preview/home?token=v1.abc", origin), true);
  assert.equal(isUntrackedAddress("https://shop.example/preview/home", origin), true);
  assert.equal(isUntrackedAddress("/previews", origin), false);
  assert.equal(isUntrackedAddress("/", origin), false);
});
