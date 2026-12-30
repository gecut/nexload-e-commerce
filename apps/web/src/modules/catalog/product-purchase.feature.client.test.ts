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

const added = { text: "محصول با موفقیت به سبد خرید افزوده شد.", tone: "success" };
const lineOf = (id: number, quantity: number) => ({
  ...cartWith(quantity).items[0],
  id: 280 + id,
  variant: { id, price: 100_000, stockQuantity: 10, title: `مدل ${id}` },
});

/** Answers that wait until the test gives them, by the model they are about. */
function waitingAnswers() {
  const give = new Map<number, (answer: unknown) => void>();
  const wait = (id: number) => () => new Promise((resolve) => give.set(id, resolve));

  return { give: (id: number, answer: unknown) => give.get(id)?.(answer), wait };
}

test("while one model is on its way into the cart another one can be added, and each has its own state and message", async () => {
  const { give, wait } = waitingAnswers();
  const dearer = productWith([variant, { ...other, price: 200_000, pricingTiers: [] }]);
  const page = await run({ "PUT /cart/items/21": wait(21), "PUT /cart/items/22": wait(22) }, "", dearer);

  events.length = 0;
  await page.act(({ quantity }) => quantity.change(3));
  await page.act(({ add }) => add.run());
  await page.act(({ variants }) => variants.select("22"));
  assert.equal(page.now.add.isPending, false);
  await page.act(({ quantity }) => quantity.change(2));
  await page.act(({ add }) => add.run());
  assert.equal(page.now.add.isPending, true);

  await page.act(() => give(21, cartWith(3)));
  // The answer about the first model says nothing under the second one.
  assert.equal(page.now.notice, null);
  assert.equal(page.now.add.isPending, true);
  await page.act(() => give(22, { ...cartWith(3), items: [lineOf(21, 3), lineOf(22, 2)] }));

  assert.deepEqual(page.now.notice, added);
  assert.equal(page.now.add.isPending, false);
  assert.deepEqual(page.calls.map(({ body, path }) => [path, body]), [["/cart/items/21", { quantity: 3 }], ["/cart/items/22", { quantity: 2 }]]);
  assert.deepEqual(events, [
    { amount: 300_000, name: "add-to-cart", productId: 7, quantity: 3 },
    { amount: 400_000, name: "add-to-cart", productId: 7, quantity: 2 },
  ]);
  await page.close();
});

test("a model that is still on its way into the cart is pending again when the visitor comes back to it", async () => {
  const { give, wait } = waitingAnswers();
  const page = await run({ "PUT /cart/items/21": wait(21) });

  await page.act(({ add }) => add.run());
  await page.act(({ variants }) => variants.select("22"));
  await page.act(({ variants }) => variants.select("21"));
  assert.equal(page.now.add.isPending, true);
  await page.act(() => give(21, cartWith(1)));

  assert.equal(page.now.add.isPending, false);
  assert.deepEqual(page.now.notice, added);
  await page.close();
});

test("a refusal that came while another model was chosen waits for the visitor to come back, and is told once", async () => {
  const { give, wait } = waitingAnswers();
  const page = await run({ "PUT /cart/items/21": wait(21) });

  await page.act(({ add }) => add.run());
  await page.act(({ variants }) => variants.select("22"));
  await page.act(() => give(21, refusal(409, "CONFLICT", "تداخل")));
  assert.equal(page.now.notice, null);

  await page.act(({ variants }) => variants.select("21"));
  assert.deepEqual(page.now.notice, { text: "این تعداد از این مدل موجود نیست.", tone: "danger" });
  await page.act(({ variants }) => variants.select("22"));
  await page.act(({ variants }) => variants.select("21"));
  assert.equal(page.now.notice, null);
  await page.close();
});

test("a success that came while another model was chosen is not told later: the cart state of the model says it", async () => {
  const { give, wait } = waitingAnswers();
  const page = await run({ "PUT /cart/items/21": wait(21) });

  await page.act(({ add }) => add.run());
  await page.act(({ variants }) => variants.select("22"));
  await page.act(() => give(21, cartWith(1)));
  await page.act(({ variants }) => variants.select("21"));

  assert.equal(page.now.cart.quantity, 1);
  assert.equal(page.now.notice, null);
  await page.close();
});

test("a double press adds the model once", async () => {
  const page = await run({ "PUT /cart/items/21": cartWith(1) });

  events.length = 0;
  await page.act(({ add }) => {
    void add.run();
    void add.run();
  });

  assert.deepEqual(page.calls.map(({ body, path }) => [path, body]), [["/cart/items/21", { quantity: 1 }]]);
  assert.equal(events.length, 1);
  await page.close();
});

test("taking one model out changes neither the count nor the message of the model chosen after it", async () => {
  const { give, wait } = waitingAnswers();
  const page = await run({ "DELETE /cart/items/301": wait(21), "GET /cart": cartWith(2) }, guestWithCart);

  await page.act(({ cart }) => cart.remove());
  await page.act(({ variants }) => variants.select("22"));
  await page.act(({ quantity }) => quantity.change(4));
  await page.act(() => give(21, cartWith(0)));

  assert.equal(page.now.quantity.value, 4);
  assert.equal(page.now.notice, null);
  await page.close();
});

test("a count chosen right after the model was taken out stays when the answer comes", async () => {
  const { give, wait } = waitingAnswers();
  const page = await run({ "DELETE /cart/items/301": wait(21), "GET /cart": cartWith(2) }, guestWithCart);

  await page.act(({ cart }) => cart.remove());
  await page.act(({ quantity }) => quantity.change(4));
  await page.act(() => give(21, cartWith(0)));

  assert.equal(page.now.quantity.value, 4);
  await page.close();
});

test("a refused change of the count stays with its model", async () => {
  const { give, wait } = waitingAnswers();
  const page = await run({ "GET /cart": cartWith(2), "PUT /cart/items/21": wait(21) }, guestWithCart);

  await page.act(({ quantity }) => quantity.change(5));
  await page.act(({ variants }) => variants.select("22"));
  await page.act(() => give(21, refusal(409, "CONFLICT", "تداخل")));

  assert.equal(page.now.notice, null);
  assert.equal(page.now.quantity.value, 1);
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

test("with the product in the cart a member goes on to the checkout", async () => {
  const page = await run({ "GET /cart": cartWith(2) }, "nexload_sid_set=1");

  assert.equal(page.now.checkout.href, "/checkout");
  await page.act(({ checkout }) => checkout.run());

  assert.deepEqual(page.router, ["push /checkout"]);
  assert.deepEqual(page.gates, []);
  await page.close();
});

test("a guest signs in first and then goes on to the checkout", async () => {
  const page = await run({ "GET /cart": cartWith(2) }, guestWithCart);

  await page.act(({ checkout }) => checkout.run());
  assert.deepEqual(page.gates.map(({ reason }) => reason), ["checkout"]);
  assert.deepEqual(page.router, []);
  await page.act(() => page.gates[0]?.onSignedIn());

  assert.deepEqual(page.router, ["push /checkout"]);
  await page.close();
});

// It runs by the clock of the browser, so it ends long after this test is of use.
const sale = { endsAt: "2099-12-29T14:30:00.000Z", price: 80_000, startsAt: "2026-12-20T08:30:00.000Z" };

test("each offered model tells its price for one piece, whether it is sold out, and its count in the cart", async () => {
  const offered = productWith([variant, { ...other, sale }, { ...variant, id: 23, stockQuantity: 0 }, { ...variant, active: false, id: 24 }]);
  const page = await run({ "GET /cart": cartWith(6) }, guestWithCart, offered);

  assert.deepEqual(page.now.variants.offered.map(({ id, inCartQuantity, isSoldOut, unitPrice }) => ({ id, inCartQuantity, isSoldOut, unitPrice })), [
    { id: 21, inCartQuantity: 6, isSoldOut: false, unitPrice: 100_000 },
    { id: 22, inCartQuantity: 0, isSoldOut: false, unitPrice: 80_000 },
    { id: 23, inCartQuantity: 0, isSoldOut: true, unitPrice: 100_000 },
  ]);
  assert.equal(page.now.variants.haveOnePrice, false);
  await page.close();
});

test("models of one price say so", async () => {
  const page = await run({});

  assert.equal(page.now.variants.haveOnePrice, true);
  await page.close();
});

test("a running sale tells the normal price, the percent it takes off and its end in words", async () => {
  const page = await run({}, "", productWith([{ ...variant, sale }]));

  assert.deepEqual(page.now.prices.unit, { discountPercent: 20, normalUnitPrice: 100_000, pricingSource: "sale", unitPrice: 80_000 });
  assert.deepEqual(page.now.prices.saleEnd, { at: "2099-12-29T14:30:00.000Z", text: "تا سه‌شنبه ۹ دی، ساعت ۱۸" });
  await page.close();
});

test("a model at its normal price has no price to strike through", async () => {
  const page = await run({});

  assert.deepEqual(page.now.prices.unit, { discountPercent: null, normalUnitPrice: null, pricingSource: "base", unitPrice: 100_000 });
  assert.equal(page.now.prices.saleEnd, null);
  await page.close();
});

test("the price of the chosen count is the current stop, and a stop above the stock is out of reach", async () => {
  const tiers = [...variant.pricingTiers, { discountBasisPoints: 2000, minimumQuantity: 20, unitPrice: 80_000 }];
  const page = await run({}, "", productWith([{ ...variant, pricingTiers: tiers }]));

  await page.act(({ quantity }) => quantity.change(7));

  assert.deepEqual(page.now.prices.stops, [
    { isCurrent: false, isReachable: true, minimumQuantity: 1, unitPrice: 100_000 },
    { isCurrent: true, isReachable: true, minimumQuantity: 5, unitPrice: 90_000 },
    { isCurrent: false, isReachable: false, minimumQuantity: 20, unitPrice: 80_000 },
  ]);
  await page.close();
});

test("the last pieces are told, and nothing left is sold out, not little", async () => {
  const stocks = productWith([5, 6, 0].map((stockQuantity) => ({ ...variant, id: 30 + stockQuantity, stockQuantity })));
  const page = await run({}, "", stocks);
  const told: unknown[] = [];

  for (const id of ["35", "36", "30"]) {
    await page.act(({ variants }) => variants.select(id));
    told.push([page.now.isLowStock, page.now.isSoldOut]);
  }

  assert.deepEqual(told, [[true, false], [false, false], [false, true]]);
  await page.close();
});

test("a sold-out model can be asked for only when the shop sends messages", async () => {
  const soldOut = [{ ...variant, stockQuantity: 0 }];

  for (const [of, offered] of [
    [productWith(soldOut), true],
    [{ ...productWith(soldOut), stockAlertsOffered: false }, false],
    [product, false],
  ] as const) {
    const page = await run({}, "", of);

    assert.equal(page.now.offersStockAlert, offered);
    await page.close();
  }
});

test("a product without a model on sale has nothing to buy", async () => {
  const nothing = productWith([{ ...variant, active: false }]);
  const page = await runFeature(() => useProductPurchase(nothing), { within: Within });

  assert.equal(page.now, null);
  await page.close();
});

test("a sale that ended while the page was open is gone from every price", async () => {
  // The page was made on 20 December 2026; the clock of the visitor is past the end of the sale.
  const ended = { endsAt: "2026-12-21T08:30:00.000Z", price: 80_000, startsAt: "2026-12-19T08:30:00.000Z" };
  const page = await run({}, "", productWith([{ ...variant, sale: ended }, other]));

  assert.deepEqual(page.now.variants.offered.map(({ unitPrice }) => unitPrice), [100_000, 100_000]);
  assert.equal(page.now.variants.haveOnePrice, true);
  assert.equal(page.now.prices.saleEnd, null);
  assert.equal(page.now.prices.unit.unitPrice, 100_000);
  assert.deepEqual(page.now.prices.stops.map(({ unitPrice }) => unitPrice), [100_000, 90_000]);
  await page.close();
});

test("a sold-out model has no price stop that can be reached", async () => {
  const page = await run({}, "", productWith([{ ...variant, stockQuantity: 0 }]));

  assert.deepEqual(page.now.prices.stops.map(({ isReachable }) => isReachable), [false, false]);
  await page.close();
});
