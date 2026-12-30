import assert from "node:assert/strict";
import test from "node:test";

import { refusal, runFeature } from "@test/run-feature";

import type { CartData } from "./_state.types";

import { useCartPage } from "./cart.feature.client";
import { CartProvider } from "./cart.provider.client";
import { useCartSeed } from "./seed.feature.client";

const line = (quantity: number) => ({
  appliedTier: null,
  baseUnitPrice: 1_200,
  id: 70,
  lineTotal: 1_000 * quantity,
  nextTier: null,
  pricingSource: "sale" as const,
  product: { id: 1, image: null, slug: "beanie", title: "کلاه" },
  quantity,
  savingsAmount: 200 * quantity,
  unitPrice: 1_000,
  variant: { id: 7, sku: "KLT-1", title: "مشکی" },
});
const cartOf = (quantity: number): CartData => ({ id: "c", items: quantity > 0 ? [line(quantity)] : [], subtotal: 1_000 * quantity });
const quoteOf = (quantity: number, status: string, discountedSubtotal: number) => ({ ...cartOf(quantity), discountedSubtotal, discountResult: { status } });

function run({ answers, cart = cartOf(2), isAuthenticated = true }: { answers?: Record<string, unknown>; cart?: CartData; isAuthenticated?: boolean } = {}) {
  return runFeature(() => {
    useCartSeed(cart);

    return useCartPage({ isAuthenticated, isEmpty: false });
  }, { answers, cookie: isAuthenticated ? "nexload_sid_set=1" : "nexload_gid_set=1", within: CartProvider });
}
const paths = (calls: { method: string; path: string }[]) => calls.map(({ method, path }) => `${method} ${path}`);

test("a discount code lowers the amount to pay until the cart changes", async () => {
  const page = await run({ answers: { "POST /cart/quote": quoteOf(2, "applied", 1_800), "PUT /cart/items/7": cartOf(3) } });

  assert.deepEqual(page.now.amounts, { code: 0, normal: 2_400, payable: 2_000, saved: 400, sale: 400, tier: 0 });
  assert.equal(page.now.discount.canApply, false);
  await page.act(({ discount }) => discount.setCode(" OFF10 "));
  assert.equal(page.now.discount.canApply, true);
  await page.act(({ discount }) => discount.apply());

  assert.deepEqual(page.calls[0]?.body, { discountCode: "OFF10" });
  assert.deepEqual(page.now.discount.applied, { code: "OFF10", discountedSubtotal: 1_800 });
  assert.deepEqual(page.now.discount.feedback, { text: "کد تخفیف با موفقیت اعمال شد.", tone: "success" });
  assert.equal(page.now.discount.isPending, false);
  assert.deepEqual(page.now.amounts, { code: 200, normal: 2_400, payable: 1_800, saved: 600, sale: 400, tier: 0 });
  await page.act(({ lines }) => lines[0]?.setQuantity(3));
  assert.equal(page.now.discount.applied, null);
  assert.equal(page.now.amounts.payable, 3_000);
  assert.equal(page.now.discount.code, " OFF10 ");
  await page.close();
});

test("a line tells its normal price, why it costs less, and how many pieces reach the next price", async () => {
  const atNormalPrice = { ...line(1), baseUnitPrice: 1_000, id: 80, pricingSource: "base" as const, savingsAmount: 0, variant: { id: 8, sku: "KLT-2", title: "سفید" } };
  const page = await run({
    cart: { id: "c", items: [{ ...line(4), nextTier: { discountBasisPoints: 3_000, minimumQuantity: 6 } }, atNormalPrice], subtotal: 5_000 },
  });

  assert.deepEqual(page.now.lines.map(({ discountText, nextTier, normalUnitPrice }) => ({ discountText, nextTier, normalUnitPrice })), [
    {
      discountText: "۱۶٪ حراج",
      nextTier: { discountPercent: 30, isFromNormalPrice: true, missingQuantity: 2, targetQuantity: 6 },
      normalUnitPrice: 1_200,
    },
    { discountText: null, nextTier: null, normalUnitPrice: null },
  ]);
  await page.close();
});

test("the cart says where the cost of sending is counted, because it is not in the amount to pay", async () => {
  const page = await run();

  assert.equal(page.now.checkout.shippingNote, "هزینه ارسال در گام بعد، با انتخاب آدرس، حساب می‌شود.");
  await page.close();
});

test("a refused discount code says so and leaves the amount alone", async () => {
  const page = await run({ answers: { "POST /cart/quote": refusal(404, "NOT_FOUND", "مورد درخواستی پیدا نشد.") } });

  await page.act(({ discount }) => discount.setCode("NOPE"));
  await page.act(({ discount }) => discount.apply());

  assert.deepEqual(page.now.discount.feedback, { text: "مورد درخواستی پیدا نشد.", tone: "danger" });
  assert.equal(page.now.discount.isPending, false);
  assert.equal(page.now.amounts.payable, 2_000);
  await page.close();
});

test("a discount is asked for the quantity that the visitor chose last", async () => {
  let save = () => {};
  const page = await run({
    answers: {
      "POST /cart/quote": quoteOf(4, "applied", 3_600),
      "PUT /cart/items/7": () => new Promise((resolve) => {
        save = () => resolve(cartOf(4));
      }),
    },
  });

  await page.act(({ lines }) => lines[0]?.setQuantity(4));
  await page.act(({ discount }) => discount.setCode("OFF10"));
  await page.act(({ discount }) => discount.apply());
  assert.deepEqual(paths(page.calls), ["PUT /cart/items/7"]);
  assert.equal(page.now.discount.isPending, true);
  await page.act(() => save());

  assert.deepEqual(paths(page.calls), ["PUT /cart/items/7", "POST /cart/quote"]);
  assert.equal(page.now.amounts.payable, 3_600);
  await page.close();
});

test("the cart is emptied after the question", async () => {
  const page = await run({ answers: { "DELETE /cart": cartOf(0) } });
  let isDone: boolean | undefined;

  await page.act(async ({ clear }) => {
    isDone = await clear.run();
  });
  assert.equal(isDone, true);
  assert.equal(page.now.view, "empty");
  assert.equal(page.now.clear.isPending, false);
  await page.close();
});

test("a cart that could not be emptied stays, with the reason until the question is closed", async () => {
  const page = await run({ answers: { "DELETE /cart": refusal(503, "SERVICE_UNAVAILABLE", "سرویس در دسترس نیست.") } });
  let isDone: boolean | undefined;

  await page.act(async ({ clear }) => {
    isDone = await clear.run();
  });
  assert.equal(isDone, false);
  assert.equal(page.now.view, "items");
  assert.equal(page.now.clear.error, "سرویس در دسترس نیست.");
  await page.act(({ clear }) => clear.dismissError());
  assert.equal(page.now.clear.error, null);
  await page.close();
});

test("a guest signs in first, and the checkout opens when the cart is saved", async () => {
  let save = () => {};
  let mayFollow: boolean | undefined;
  const page = await run({
    answers: {
      "PUT /cart/items/7": () => new Promise((resolve) => {
        save = () => resolve(cartOf(3));
      }),
    },
    isAuthenticated: false,
  });

  assert.equal(page.now.checkout.href, "/auth?return=%2Fcheckout");
  assert.equal(page.now.checkout.needsSignIn, true);
  await page.act(({ lines }) => lines[0]?.setQuantity(3));
  await page.act(({ checkout }) => {
    mayFollow = checkout.follow();
  });
  assert.equal(mayFollow, false);
  assert.deepEqual(page.gates.map(({ reason }) => reason), ["checkout"]);
  await page.act(() => page.gates[0]?.onSignedIn());
  assert.deepEqual(page.router, []);
  await page.act(() => save());

  assert.deepEqual(page.router, ["push /checkout"]);
  await page.close();
});

test("a member follows the link to the checkout", async () => {
  let mayFollow: boolean | undefined;
  const page = await run();

  assert.equal(page.now.checkout.href, "/checkout");
  assert.equal(page.now.checkout.needsSignIn, false);
  await page.act(({ checkout }) => {
    mayFollow = checkout.follow();
  });
  assert.equal(mayFollow, true);
  assert.deepEqual(page.gates, []);
  await page.close();
});

test("a visitor without a cart sees the empty cart before the cart is there", async () => {
  const page = await runFeature(() => useCartPage({ isAuthenticated: false, isEmpty: true }), { within: CartProvider });

  assert.equal(page.now.view, "empty");
  assert.equal(page.now.cart, null);
  await page.close();
});

test("a cart that never loaded can be read again", async () => {
  const page = await runFeature(() => {
    useCartSeed(null);

    return useCartPage({ isAuthenticated: false, isEmpty: false });
  }, { answers: { "GET /cart": cartOf(1) }, cookie: "nexload_gid_set=1", within: CartProvider });

  assert.equal(page.now.view, "error");
  await page.act(({ reload }) => reload());
  assert.equal(page.now.view, "items");
  assert.equal(page.now.itemCount, 1);
  await page.close();
});

type QuoteCall = { body: { discountCode?: string } };
/** The shop answers one amount for every code, and the full amount without one. */
const quoteFor = ({ body }: QuoteCall) => (body.discountCode ? quoteOf(2, "applied", body.discountCode === "OFF10" ? 1_800 : 1_600) : quoteOf(2, "not-applied", 2_000));
const quotesOf = (calls: { body: unknown; path: string }[]) => calls.filter(({ path }) => path === "/cart/quote").map(({ body }) => body);

test("an applied code is taken off with an empty field, or with a field that still holds it", async () => {
  for (const field of ["", "OFF10"]) {
    const page = await run({ answers: { "POST /cart/quote": quoteFor } });

    assert.equal(page.now.discount.action, "apply");
    await page.act(({ discount }) => discount.setCode("OFF10"));
    await page.act(({ discount }) => discount.apply());
    assert.equal(page.now.amounts.payable, 1_800);
    await page.act(({ discount }) => discount.setCode(field));
    assert.equal(page.now.discount.action, "remove");
    assert.equal(page.now.discount.canApply, true);
    await page.act(({ discount }) => discount.apply());

    assert.deepEqual(quotesOf(page.calls), [{ discountCode: "OFF10" }, {}]);
    assert.equal(page.now.discount.applied, null);
    assert.equal(page.now.discount.code, "");
    assert.deepEqual(page.now.discount.feedback, { text: "کد تخفیف حذف شد.", tone: "success" });
    assert.equal(page.now.amounts.payable, 2_000);
    assert.equal(page.now.discount.action, "apply");
    assert.equal(page.now.discount.canApply, false);
    await page.close();
  }
});

test("a code stays applied when the shop cannot be reached to change it", async () => {
  let isLost = false;
  const page = await run({ answers: { "POST /cart/quote": (call: QuoteCall) => (isLost ? refusal(503, "SERVICE_UNAVAILABLE", "بعداً تلاش کنید.") : quoteFor(call)) } });

  await page.act(({ discount }) => discount.setCode("OFF10"));
  await page.act(({ discount }) => discount.apply());
  isLost = true;
  for (const code of ["OFF10", "OFF20"]) {
    await page.act(({ discount }) => discount.setCode(code));
    await page.act(({ discount }) => discount.apply());

    assert.deepEqual(page.now.discount.feedback, { text: "بعداً تلاش کنید.", tone: "danger" });
    assert.equal(page.now.discount.applied?.code, "OFF10");
    assert.equal(page.now.discount.code, code);
    assert.equal(page.now.amounts.payable, 1_800);
  }
  await page.close();
});

test("another code takes the place of the applied one", async () => {
  const page = await run({ answers: { "POST /cart/quote": quoteFor } });

  await page.act(({ discount }) => discount.setCode("OFF10"));
  await page.act(({ discount }) => discount.apply());
  await page.act(({ discount }) => discount.setCode("OFF20"));
  assert.equal(page.now.discount.action, "change");
  await page.act(({ discount }) => discount.apply());

  assert.deepEqual(page.now.discount.applied, { code: "OFF20", discountedSubtotal: 1_600 });
  assert.equal(page.now.discount.action, "remove");
  await page.close();
});

test("a code that a change of the cart dropped is applied again", async () => {
  const page = await run({ answers: { "POST /cart/quote": quoteFor, "PUT /cart/items/7": cartOf(3) } });

  await page.act(({ discount }) => discount.setCode("OFF10"));
  await page.act(({ discount }) => discount.apply());
  await page.act(({ lines }) => lines[0]?.setQuantity(3));
  assert.equal(page.now.discount.action, "apply");
  assert.equal(page.now.discount.canApply, true);
  await page.act(({ discount }) => discount.setCode(""));

  assert.equal(page.now.discount.canApply, false);
  await page.close();
});

test("a press with nothing to apply and nothing to take off sends nothing", async () => {
  const page = await run();

  await page.act(({ discount }) => discount.setCode("  "));
  await page.act(({ discount }) => discount.apply());

  assert.deepEqual(page.calls, []);
  assert.equal(page.now.discount.feedback, null);
  await page.close();
});

test("a code typed while the applied one is taken off stays in the field", async () => {
  let answer = () => {};
  const page = await run({
    answers: {
      "POST /cart/quote": (call: QuoteCall) => (call.body.discountCode ? quoteFor(call) : new Promise((resolve) => {
        answer = () => resolve(quoteFor(call));
      })),
    },
  });

  await page.act(({ discount }) => discount.setCode("OFF10"));
  await page.act(({ discount }) => discount.apply());
  await page.act(({ discount }) => discount.apply());
  await page.act(({ discount }) => discount.setCode("OFF20"));
  await page.act(() => answer());

  assert.equal(page.now.discount.applied, null);
  assert.equal(page.now.discount.code, "OFF20");
  await page.close();
});

test("the last of two discount requests wins, in whatever order the answers come", async () => {
  const answers: Record<string, () => void> = {};
  const page = await run({
    answers: {
      "POST /cart/quote": (call: QuoteCall) => new Promise((resolve) => {
        answers[call.body.discountCode ?? ""] = () => resolve(quoteFor(call));
      }),
    },
  });

  await page.act(({ discount }) => discount.setCode("OFF10"));
  await page.act(({ discount }) => discount.apply());
  await page.act(({ discount }) => discount.setCode("OFF20"));
  await page.act(({ discount }) => discount.apply());
  await page.act(() => answers.OFF10?.());
  // The first answer shows no money and does not end the waiting.
  assert.equal(page.now.discount.applied, null);
  assert.equal(page.now.discount.isPending, true);
  await page.act(() => answers.OFF20?.());
  assert.deepEqual(page.now.discount.applied, { code: "OFF20", discountedSubtotal: 1_600 });
  assert.equal(page.now.discount.isPending, false);

  await page.act(({ discount }) => discount.setCode("OFF10"));
  await page.act(({ discount }) => discount.apply());
  await page.act(({ discount }) => discount.setCode("OFF20-B"));
  await page.act(({ discount }) => discount.apply());
  await page.act(() => answers["OFF20-B"]?.());
  await page.act(() => answers.OFF10?.());

  assert.deepEqual(page.now.discount.applied, { code: "OFF20-B", discountedSubtotal: 1_600 });
  assert.equal(page.now.amounts.payable, 1_600);
  await page.close();
});

test("an answer for the cart before a change shows no money, and a new request does", async () => {
  const answers: (() => void)[] = [];
  const page = await run({
    answers: {
      "POST /cart/quote": () => new Promise((resolve) => {
        const quote = answers.length === 0 ? quoteOf(2, "applied", 1_800) : quoteOf(3, "applied", 2_700);

        answers.push(() => resolve(quote));
      }),
      "PUT /cart/items/7": cartOf(3),
    },
  });

  await page.act(({ discount }) => discount.setCode("OFF10"));
  await page.act(({ discount }) => discount.apply());
  await page.act(({ lines }) => lines[0]?.setQuantity(3));
  await page.act(({ discount }) => discount.apply());
  await page.act(() => answers[1]?.());
  await page.act(() => answers[0]?.());

  assert.deepEqual(page.now.discount.applied, { code: "OFF10", discountedSubtotal: 2_700 });
  assert.equal(page.now.amounts.payable, 2_700);
  assert.equal(page.now.discount.isPending, false);
  await page.close();
});
