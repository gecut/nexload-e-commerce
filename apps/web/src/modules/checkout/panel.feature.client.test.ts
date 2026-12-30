import assert from "node:assert/strict";
import test from "node:test";

import { refusal, runFeature } from "@test/run-feature";

import { CartProvider } from "@/modules/carts/features";

import type { CheckoutState } from "./_state.types";

import { useCheckoutPanel } from "./panel.feature.client";

const home = { city: "تهران", fullAddress: "خیابان یک", id: 11, label: "خانه", province: "تهران", receiverName: "علی" };
const office = { ...home, id: 12, label: "محل کار" };
const post = { deliveryEstimate: "۲ روز", description: null, id: 31, paymentMode: "prepaid", price: 80_000, title: "پست" };
const courier = { ...post, id: 32, price: 120_000, title: "پیک" };
const cart = { id: "c", items: [{ id: 1, lineTotal: 1_000_000, quantity: 2, variant: { id: 7 } }], subtotal: 1_000_000 };
const emptyCart = { id: "c", items: [], subtotal: 0 };

/** The answer of the shop for a choice, with only the fields that the feature reads. */
function previewOf({ addressId = 11, finalAmount = 1_080_000, methods = [post, courier], shippingId = 31 as null | number, status = "not-applied" } = {}) {
  return {
    addresses: [home, office],
    availableShippingMethods: methods,
    discountResult: { status },
    finalAmount,
    selectedAddressId: addressId,
    selectedShippingMethodId: shippingId,
  };
}

function stateOf(preview = previewOf()): CheckoutState {
  return {
    addressId: String(preview.selectedAddressId),
    addresses: preview.addresses,
    cart,
    preview,
    previewFailure: null,
    shippingMethodId: String(preview.selectedShippingMethodId ?? ""),
  } as unknown as CheckoutState;
}

const run = (answers: Record<string, unknown>, initial = stateOf()) =>
  runFeature(() => useCheckoutPanel(initial), { answers: { "GET /cart": cart, ...answers }, cookie: "nexload_sid_set=1", within: CartProvider });
/** The amount that the button to pay shows. */
const amountOf = ({ now }: Awaited<ReturnType<typeof run>>) => now.preview?.finalAmount ?? null;
const bodiesOf = (calls: { body: unknown; path: string }[], path: string) => calls.filter((call) => call.path === path).map(({ body }) => body as Record<string, unknown>);
const paths = (calls: { method: string; path: string }[]) => calls.map(({ method, path }) => `${method} ${path}`);

test("paying places the order with the shown amount and opens the gateway", async () => {
  const page = await run({
    "GET /cart": emptyCart,
    "POST /checkout/orders": { id: 7 },
    "POST /payments/attempts": { redirectUrl: "https://gateway.test/7" },
  });

  assert.deepEqual(page.now.can, { choose: true, pay: true });
  await page.act(({ pay }) => pay());

  const [order] = bodiesOf(page.calls, "/checkout/orders");

  assert.deepEqual({ ...order, idempotencyKey: "" }, { addressId: 11, expectedTotal: 1_080_000, idempotencyKey: "", shippingMethodId: 31 });
  assert.equal(bodiesOf(page.calls, "/payments/attempts")[0]?.orderId, 7);
  assert.deepEqual(page.left, ["https://gateway.test/7"]);
  // The page is on its way to the gateway, so nothing may be pressed again.
  assert.equal(page.now.isPending, true);
  await page.close();
});

test("a second press while the first one is on its way orders once", async () => {
  const page = await run({
    "GET /cart": emptyCart,
    "POST /checkout/orders": { id: 8 },
    "POST /payments/attempts": { redirectUrl: "https://gateway.test/8" },
  });

  await page.act(({ pay }) => {
    void pay();

    return pay();
  });

  assert.equal(bodiesOf(page.calls, "/checkout/orders").length, 1);
  assert.equal(bodiesOf(page.calls, "/payments/attempts").length, 1);
  await page.close();
});

test("a gateway that does not open leaves the order, and the next press pays the same one", async () => {
  let isDown = true;
  const page = await run({
    "GET /cart": emptyCart,
    "POST /checkout/orders": { id: 9 },
    "POST /payments/attempts": () => (isDown ? refusal(503, "SERVICE_UNAVAILABLE", "درگاه پاسخ نمی‌دهد.") : { redirectUrl: "https://gateway.test/9" }),
  });

  await page.act(({ pay }) => pay());
  assert.equal(page.now.unpaidOrderId, 9);
  assert.deepEqual(page.now.can, { choose: false, pay: true });
  assert.equal(page.now.notice?.tone, "warning");
  assert.equal(page.now.isPending, false);
  isDown = false;
  await page.act(({ pay }) => pay());

  assert.equal(bodiesOf(page.calls, "/checkout/orders").length, 1);
  const attempts = bodiesOf(page.calls, "/payments/attempts");

  assert.equal(attempts.length, 2);
  assert.equal(attempts[0]?.idempotencyKey, attempts[1]?.idempotencyKey);
  assert.deepEqual(page.left, ["https://gateway.test/9"]);
  await page.close();
});

test("a changed total orders nothing, shows the new amount and asks to pay again with the same key", async () => {
  let isOld = true;
  const page = await run({
    "POST /checkout/orders": () => (isOld ? refusal(409, "PRICE_CHANGED", "مبلغ سفارش تغییر کرده است.") : { id: 10 }),
    "POST /checkout/preview": previewOf({ finalAmount: 1_200_000 }),
    "POST /payments/attempts": { redirectUrl: "https://gateway.test/10" },
  });

  await page.act(({ pay }) => pay());
  assert.equal(amountOf(page), 1_200_000);
  assert.equal(page.now.notice?.tone, "warning");
  assert.equal(page.now.isPending, false);
  assert.deepEqual(page.left, []);
  isOld = false;
  await page.act(({ pay }) => pay());

  const orders = bodiesOf(page.calls, "/checkout/orders");

  assert.deepEqual(orders.map(({ expectedTotal }) => expectedTotal), [1_080_000, 1_200_000]);
  assert.equal(orders[0]?.idempotencyKey, orders[1]?.idempotencyKey);
  assert.deepEqual(page.left, ["https://gateway.test/10"]);
  await page.close();
});

test("an old amount cannot be paid when the new one could not be read, until the visitor tries again", async () => {
  let isDown = true;
  const page = await run({
    "POST /checkout/orders": refusal(409, "PRICE_CHANGED", "مبلغ سفارش تغییر کرده است."),
    "POST /checkout/preview": () => (isDown ? refusal(503, "SERVICE_UNAVAILABLE", "سرویس در دسترس نیست.") : previewOf({ finalAmount: 1_300_000 })),
  });

  await page.act(({ pay }) => pay());
  assert.equal(amountOf(page), null);
  assert.deepEqual(page.now.failure, { kind: "failed", message: "مبلغ سفارش تغییر کرده است، اما مبلغ تازه خوانده نشد. هنوز سفارشی ثبت نشده است." });
  isDown = false;
  await page.act(({ reload }) => reload());

  assert.equal(amountOf(page), 1_300_000);
  assert.equal(page.now.isLoading, false);
  assert.equal(page.now.failure, null);
  await page.close();
});

test("an order that the shop refuses says why, and the visitor can press again", async () => {
  const page = await run({ "POST /checkout/orders": refusal(409, "CONFLICT", "درخواست با وضعیت فعلی سازگار نیست.") });

  await page.act(({ pay }) => pay());

  assert.deepEqual(page.now.notice, { text: "درخواست با وضعیت فعلی سازگار نیست.", tone: "danger" });
  assert.equal(page.now.isPending, false);
  assert.equal(page.now.unpaidOrderId, null);
  await page.close();
});

test("another address and another way of sending are priced again", async () => {
  const page = await run({
    "POST /checkout/preview": ({ body }: { body: { addressId: number; shippingMethodId: number } }) =>
      previewOf({ addressId: body.addressId, finalAmount: body.shippingMethodId === 32 ? 1_120_000 : 1_090_000, shippingId: body.shippingMethodId }),
  });

  await page.act(({ address }) => address.choose("12"));
  assert.equal(page.now.address.id, "12");
  assert.equal(amountOf(page), 1_090_000);
  await page.act(({ shipping }) => shipping.choose("32"));

  assert.deepEqual(bodiesOf(page.calls, "/checkout/preview"), [
    { addressId: 12, shippingMethodId: 31 },
    { addressId: 12, shippingMethodId: 32 },
  ]);
  assert.equal(page.now.shipping.selected?.title, "پیک");
  assert.equal(amountOf(page), 1_120_000);
  assert.equal(page.now.isPreviewPending, false);
  await page.close();
});

test("a late answer for an earlier address does not replace the last choice", async () => {
  const answers: Record<string, () => void> = {};
  const page = await run({
    "POST /checkout/preview": ({ body }: { body: { addressId: number } }) => new Promise((resolve) => {
      answers[body.addressId] = () => resolve(previewOf({ addressId: body.addressId, finalAmount: body.addressId === 11 ? 1_111_000 : 1_222_000 }));
    }),
  });

  await page.act(({ address }) => address.choose("12"));
  assert.deepEqual(page.now.can, { choose: true, pay: false });
  await page.act(({ address }) => address.choose("11"));
  await page.act(() => answers[11]?.());
  await page.act(() => answers[12]?.());

  assert.equal(page.now.address.id, "11");
  assert.equal(amountOf(page), 1_111_000);
  await page.close();
});

test("an address that nothing is sent to cannot be paid", async () => {
  const page = await run({}, stateOf(previewOf({ methods: [], shippingId: null })));

  assert.deepEqual(page.now.can, { choose: true, pay: false });
  assert.equal(page.now.shipping.selected, undefined);
  await page.act(({ pay }) => pay());

  assert.deepEqual(page.now.notice, { text: "نشانی و روش ارسال را انتخاب کنید.", tone: "danger" });
  assert.deepEqual(bodiesOf(page.calls, "/checkout/orders"), []);
  await page.close();
});

test("a discount code is applied, ordered with, and taken off with the same button", async () => {
  const page = await run({
    "POST /checkout/orders": refusal(409, "CONFLICT", "درخواست با وضعیت فعلی سازگار نیست."),
    "POST /checkout/preview": ({ body }: { body: { discountCode?: string } }) =>
      (body.discountCode ? previewOf({ finalAmount: 980_000, status: "applied" }) : previewOf()),
  });

  assert.equal(page.now.discount.action, "apply");
  await page.act(({ discount }) => discount.setInput(" OFF10 "));
  await page.act(({ discount }) => discount.submit());
  assert.equal(page.now.discount.input, "OFF10");
  assert.equal(page.now.discount.notice, "کد تخفیف اعمال شد.");
  assert.equal(page.now.discount.action, "remove");
  assert.equal(amountOf(page), 980_000);
  await page.act(({ pay }) => pay());
  assert.equal(bodiesOf(page.calls, "/checkout/orders")[0]?.discountCode, "OFF10");
  await page.act(({ discount }) => discount.setInput("OFF1"));
  assert.equal(page.now.discount.action, "change");
  await page.act(({ discount }) => discount.setInput("OFF10"));
  await page.act(({ discount }) => discount.submit());

  assert.equal(page.now.discount.input, "");
  assert.equal(page.now.discount.notice, "کد تخفیف حذف شد.");
  assert.equal(page.now.discount.action, "apply");
  assert.equal(amountOf(page), 1_080_000);
  assert.deepEqual(bodiesOf(page.calls, "/checkout/preview"), [
    { addressId: 11, discountCode: "OFF10", shippingMethodId: 31 },
    { addressId: 11, shippingMethodId: 31 },
  ]);
  await page.close();
});

test("a code that the cart cannot use is refused at its field and keeps the amount", async () => {
  const page = await run({ "POST /checkout/preview": previewOf({ finalAmount: 999, status: "rejected" }) });

  await page.act(({ discount }) => discount.setInput("OFF10"));
  await page.act(({ discount }) => discount.submit());
  assert.equal(page.now.discount.error, "این کد برای سبد فعلی قابل استفاده نیست.");
  assert.equal(page.now.discount.input, "OFF10");
  assert.equal(amountOf(page), 1_080_000);
  await page.act(({ discount }) => discount.setInput("OFF1"));

  assert.equal(page.now.discount.error, undefined);
  await page.close();
});

test("a code that does not exist is refused at its field, not as a message of the page", async () => {
  const page = await run({ "POST /checkout/preview": refusal(404, "NOT_FOUND", "مورد درخواستی پیدا نشد.") });

  await page.act(({ discount }) => discount.setInput("NOPE"));
  await page.act(({ discount }) => discount.submit());

  assert.equal(page.now.discount.error, "این کد تخفیف معتبر نیست.");
  assert.equal(page.now.notice, null);
  await page.close();
});

test("a first amount that could not be read tells why, and a conflict does not offer the same again", async () => {
  const none = { ...stateOf(), addressId: "", addresses: [], preview: null, shippingMethodId: "" };
  const conflict = await run({}, { ...none, previewFailure: { kind: "conflict", message: "موجودی کافی نیست." } });

  assert.deepEqual(conflict.now.failure, { kind: "conflict", message: "موجودی کافی نیست." });
  await conflict.close();
  const page = await run({ "POST /checkout/preview": () => Promise.reject(new Error("offline")) }, { ...none, previewFailure: { kind: "failed", message: "سرویس در دسترس نیست." } });

  assert.deepEqual(page.now.failure, { kind: "failed", message: "سرویس در دسترس نیست." });
  await page.act(({ reload }) => reload());

  // The newest reason replaces the first one.
  assert.deepEqual(page.now.failure, { kind: "failed", message: "ارتباط با سرویس فروشگاه برقرار نشد." });
  await page.close();
});

test("the cart is read again as soon as the order exists, because its goods left it", async () => {
  const page = await run({
    "GET /cart": emptyCart,
    "POST /checkout/orders": { id: 14 },
    "POST /payments/attempts": { redirectUrl: "https://gateway.test/14" },
  });

  await page.act(({ pay }) => pay());

  assert.deepEqual(paths(page.calls).filter((path) => path !== "POST /payments/attempts"), ["POST /checkout/orders", "GET /cart"]);
  await page.close();
});
