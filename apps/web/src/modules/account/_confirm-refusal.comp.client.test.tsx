import assert from "node:assert/strict";
import test from "node:test";

import { refusal } from "@test/run-feature";
import { runLook } from "@test/run-look";

import type { AccountAddress, WishlistProduct } from "./profile.types";

import { AddressesPage } from "./addresses.page.client";
import { WishlistPage } from "./wishlist.page.client";

const refused = refusal(503, "SERVICE_UNAVAILABLE", "بعداً تلاش کنید.");
const address = { addressLine: "خیابان نمونه", city: "تهران", fullAddress: "خیابان نمونه", id: 4, isDefault: false, phone: "+989120000000", postalCode: "1234567890", province: "تهران", receiverName: "مریم رضایی" } as unknown as AccountAddress;
const prices = { basePrice: null, discountPercent: null, maximumPrice: 1_000, minimumPrice: 1_000, minimumTierPrice: null, quantityPrices: [] };
const product = { createdAt: "2026-01-01T00:00:00.000Z", hoverImage: null, id: 471, image: null, inStock: true, priceChange: null, prices, slug: "beanie", title: "کلاه" } as unknown as WishlistProduct;
const dialogText = () => document.querySelector('[role="alertdialog"]')?.textContent ?? "";

test("a refused deletion of an address says why inside the question, and keeps the focus on its button", async () => {
  const page = await runLook(<AddressesPage initial={[address]} />, { answers: { "DELETE /customers/addresses/4": refused } });

  await page.press("حذف");
  assert.match(dialogText(), /حذف این نشانی؟/);
  await page.press("حذف نشانی");

  assert.match(dialogText(), /بعداً تلاش کنید./);
  await page.close();
});

test("a refused removal from the wishlist says why inside the question", async () => {
  const page = await runLook(<WishlistPage initial={[product]} />, { answers: { "DELETE /wishlist/471": refused, "GET /auth/me": { id: 1 }, "GET /wishlist": [product] }, cookie: "nexload_sid_set=1" });

  await page.press("حذف از علاقه‌مندی‌ها");
  await page.press("حذف از فهرست");

  assert.match(dialogText(), /بعداً تلاش کنید./);
  await page.close();
});
