import assert from "node:assert/strict";
import test, { after, before } from "node:test";

import { refusal, runFeature } from "@test/run-feature";
import { PathnameContext } from "next/dist/shared/lib/hooks-client-context.shared-runtime";
import { createElement, type ReactNode } from "react";

import { CartProvider } from "@/modules/carts/features";

import type { PurchaseVariant } from "./_purchase-state.util";
import type { AwaitedProduct } from "./awaited.types";

import { useProductPurchase } from "./product-purchase.feature.client";

type ModuleMocker = { module: (specifier: string, factory: () => Record<string, unknown>) => void };

// "bun:test" is loaded through a variable so the web tsconfig needs no Bun types.
const bunTestSpecifier = "bun:test";
const { mock } = (await import(bunTestSpecifier)) as { mock: ModuleMocker };

const events: unknown[] = [];
const statistics = { ...(await import("@/shared/lib/analytics.service.client")) };

before(() => {
  mock.module("@/shared/lib/analytics.service.client", () => ({ ...statistics, track: (event: unknown) => void events.push(event) }));
});
// The other test files of the process get the real one back.
after(() => {
  mock.module("@/shared/lib/analytics.service.client", () => statistics);
});

// Literal fixture: only the fields the purchase reads.
const variant: PurchaseVariant = {
  active: true,
  id: 21,
  price: 100_000,
  pricingTiers: [{ discountBasisPoints: 1000, minimumQuantity: 5, unitPrice: 90_000 }],
  sale: null,
  sku: "SKU-21",
  stockQuantity: 10,
  title: "مدل یک",
};
const other: PurchaseVariant = { ...variant, id: 22, sku: "SKU-22", title: "مدل دو" };
const guestWithCart = "nexload_gid_set=1";

const productWith = (variants: PurchaseVariant[]) => ({
  asOf: "2026-12-20T08:30:00.000Z",
  id: 7,
  image: null,
  slug: "cap",
  stockAlertsOffered: true,
  title: "کلاه",
  variants,
}) as unknown as AwaitedProduct;

const cartWith = (quantity: number) => ({
  id: "c1",
  items: quantity === 0 ? [] : [{
    id: 301,
    lineTotal: quantity * 100_000,
    product: { id: 7, image: null, slug: "cap", title: "کلاه" },
    quantity,
    unitPrice: 100_000,
    variant: { id: 21, price: 100_000, stockQuantity: 10, title: "مدل یک" },
  }],
  subtotal: quantity * 100_000,
});

function Within({ children }: { children: ReactNode }) {
  return createElement(PathnameContext.Provider, { value: "/shop/cap" }, createElement(CartProvider, null, children));
}

const product = productWith([variant, other]);
/** For a product that has a variant on sale. */
function usePurchase(of: AwaitedProduct) {
  const purchase = useProductPurchase(of);

  assert.ok(purchase);

  return purchase;
}

const run = (answers: Record<string, unknown>, cookie = "", of = product) =>
  runFeature(() => usePurchase(of), { answers, cookie, within: Within });

test("adding puts the chosen count into the cart, says so and counts one event", async () => {
  const page = await run({ "PUT /cart/items/21": cartWith(3) });

  events.length = 0;
  await page.act(({ quantity }) => quantity.change(3));
  assert.equal(page.now.quantity.value, 3);
  assert.equal(page.now.prices.lineTotal, 300_000);
  assert.deepEqual(page.calls, []);
  await page.act(({ add }) => add.run());

  assert.deepEqual(page.calls, [{ body: { quantity: 3 }, method: "PUT", path: "/cart/items/21" }]);
  assert.deepEqual(page.now.notice, { text: "محصول با موفقیت به سبد خرید افزوده شد.", tone: "success" });
  assert.equal(page.now.cart.quantity, 3);
  assert.equal(page.now.add.isPending, false);
  assert.deepEqual(events, [{ amount: 300_000, name: "add-to-cart", productId: 7, quantity: 3 }]);
  await page.close();
});

test("a refused product stays out of the cart, keeps the count and says why", async () => {
  const page = await run({ "PUT /cart/items/21": refusal(409, "CONFLICT", "تداخل") });

  events.length = 0;
  await page.act(({ quantity }) => quantity.change(4));
  await page.act(({ add }) => add.run());

  assert.deepEqual(page.now.notice, { text: "این تعداد از این مدل موجود نیست.", tone: "danger" });
  assert.equal(page.now.cart.quantity, 0);
  assert.equal(page.now.quantity.value, 4);
  assert.equal(page.now.add.isPending, false);
  assert.deepEqual(events, []);
  await page.close();
});

test("the add button waits while the shop answers", async () => {
  let answer: (cart: unknown) => void = () => undefined;
  const page = await run({ "PUT /cart/items/21": () => new Promise((resolve) => (answer = resolve)) });

  await page.act(({ add }) => add.run());
  assert.equal(page.now.add.isPending, true);
  assert.equal(page.now.cart.isPending, true);
  await page.act(() => answer(cartWith(1)));

  assert.equal(page.now.add.isPending, false);
  assert.equal(page.now.cart.isPending, false);
  await page.close();
});

test("with the product in the cart the count changes the cart, and never goes above the stock", async () => {
  const page = await run({ "GET /cart": cartWith(2), "PUT /cart/items/21": cartWith(10) }, guestWithCart);

  assert.equal(page.now.quantity.value, 2);
  await page.act(({ quantity }) => quantity.change(99));

  assert.deepEqual(page.calls.map(({ body, method, path }) => [method, path, body]), [
    ["GET", "/cart", ""],
    ["PUT", "/cart/items/21", { quantity: 10 }],
  ]);
  assert.equal(page.now.quantity.value, 10);
  assert.equal(page.now.prices.unit.unitPrice, 90_000);
  assert.equal(page.now.notice, null);
  await page.close();
});

test("taking the product out says so and starts again at one piece", async () => {
  const page = await run({ "DELETE /cart/items/301": cartWith(0), "GET /cart": cartWith(2) }, guestWithCart);

  await page.act(({ cart }) => cart.remove());

  assert.deepEqual(page.calls.map(({ method, path }) => `${method} ${path}`), ["GET /cart", "DELETE /cart/items/301"]);
  assert.deepEqual(page.now.notice, { text: "محصول از سبد خرید شما حذف شد.", tone: "success" });
  assert.equal(page.now.cart.quantity, 0);
  assert.equal(page.now.quantity.value, 1);
  await page.close();
});

test("another model starts at one piece, without the message about the model before", async () => {
  const page = await run({ "PUT /cart/items/21": refusal(409, "CONFLICT", "تداخل") });

  await page.act(({ quantity }) => quantity.change(4));
  await page.act(({ add }) => add.run());
  await page.act(({ variants }) => variants.select("22"));

  assert.equal(page.now.variants.selected.id, 22);
  assert.equal(page.now.quantity.value, 1);
  assert.equal(page.now.notice, null);
  await page.close();
});

test("a sold-out model shows the price of one piece, also with the model in the cart", async () => {
  const soldOut = productWith([{ ...variant, stockQuantity: 0 }]);
  const page = await run({ "GET /cart": cartWith(6) }, guestWithCart, soldOut);

  assert.equal(page.now.isSoldOut, true);
  assert.equal(page.now.prices.lineTotal, 100_000);
  await page.act(({ readStock }) => readStock());
  assert.deepEqual(page.router, ["refresh"]);
  await page.close();
});

test("a product without a model on sale has nothing to buy", async () => {
  const nothing = productWith([{ ...variant, active: false }]);
  const page = await runFeature(() => useProductPurchase(nothing), { within: Within });

  assert.equal(page.now, null);
  await page.close();
});
