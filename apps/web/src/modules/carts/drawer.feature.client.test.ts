import assert from "node:assert/strict";
import test from "node:test";

import { refusal, runFeature } from "@test/run-feature";

import { CartProvider } from "./cart.provider.client";
import { useCartDrawer } from "./drawer.feature.client";
import { useCartSeed } from "./seed.feature.client";

const member = { displayName: null, id: 1, phone: "+989120000000", requiresProfileCompletion: false };
const line = (id: number, variantId: number, quantity: number) => ({
  appliedTier: null,
  baseUnitPrice: 1_000,
  id,
  lineTotal: 1_000 * quantity,
  nextTier: null,
  pricingSource: "base" as const,
  product: { id: 1, image: null, slug: "beanie", title: "کلاه" },
  quantity,
  savingsAmount: 0,
  unitPrice: 1_000,
  variant: { id: variantId, sku: "KLT-1", title: "مشکی" },
});
const twoLines = { id: "c", items: [line(70, 7, 2), line(80, 8, 1)], subtotal: 3_000 };
const oneLine = { id: "c", items: [line(80, 8, 1)], subtotal: 1_000 };

function run(shop: { answers?: Record<string, unknown>; cookie?: string; isOpen?: boolean }) {
  const steps: string[] = [];

  return runFeature(() => {
    useCartSeed(twoLines);

    return { drawer: useCartDrawer({ isOpen: shop.isOpen ?? true, onLeave: () => void steps.push("closed") }), steps };
  }, { answers: shop.answers, cookie: shop.cookie, within: CartProvider });
}
const paths = (calls: { method: string; path: string }[]) => calls.map(({ method, path }) => `${method} ${path}`);

test("a member goes to the checkout, and the drawer closes on the way", async () => {
  const page = await run({ answers: { "GET /auth/me": member }, cookie: "nexload_sid_set=1" });

  assert.equal(page.now.drawer.view, "items");
  assert.equal(page.now.drawer.subtotal, 3_000);
  assert.equal(page.now.drawer.checkout.isGuest, false);
  await page.act(({ drawer }) => drawer.checkout.run());

  assert.deepEqual(page.now.steps, ["closed"]);
  assert.deepEqual(page.router, ["push /checkout"]);
  // Asked once, when the drawer opened.
  assert.deepEqual(paths(page.calls), ["GET /auth/me"]);
  await page.close();
});

test("a guest signs in after the drawer is closed and then goes to the checkout", async () => {
  const page = await run({});

  assert.equal(page.now.drawer.checkout.isGuest, true);
  await page.act(({ drawer }) => drawer.checkout.run());
  assert.deepEqual(page.now.steps, ["closed"]);
  assert.deepEqual(page.gates.map(({ reason }) => reason), ["checkout"]);
  assert.deepEqual(page.router, []);
  await page.act(() => page.gates[0]?.onSignedIn());

  assert.deepEqual(page.router, ["push /checkout"]);
  await page.close();
});

test("a lost answer about the visitor makes no guest of a member: the press asks again", async () => {
  let isLost = true;
  const page = await run({
    answers: { "GET /auth/me": () => (isLost ? refusal(503, "SERVICE_UNAVAILABLE", "بعداً تلاش کنید.") : member) },
    cookie: "nexload_sid_set=1",
  });

  assert.equal(page.now.drawer.checkout.isGuest, false);
  isLost = false;
  await page.act(({ drawer }) => drawer.checkout.run());

  assert.deepEqual(page.gates, []);
  assert.deepEqual(page.router, ["push /checkout"]);
  await page.close();
});

test("a visitor who cannot be recognised goes to the checkout, where the server asks for the sign-in", async () => {
  const page = await run({ answers: { "GET /auth/me": refusal(503, "SERVICE_UNAVAILABLE", "بعداً تلاش کنید.") }, cookie: "nexload_sid_set=1" });

  await page.act(({ drawer }) => drawer.checkout.run());

  assert.deepEqual(page.gates, []);
  assert.deepEqual(page.router, ["push /checkout"]);
  await page.close();
});

test("a press before it is known who the visitor is asks for that first", async () => {
  const page = await run({ answers: { "GET /auth/me": member }, cookie: "nexload_sid_set=1", isOpen: false });

  // A closed drawer asks nothing.
  assert.deepEqual(page.calls, []);
  await page.act(({ drawer }) => drawer.checkout.run());

  assert.deepEqual(paths(page.calls), ["GET /auth/me"]);
  assert.deepEqual(page.router, ["push /checkout"]);
  await page.close();
});

test("the checkout waits until the last change of a line is saved", async () => {
  let save = () => {};
  const page = await run({
    answers: {
      "GET /auth/me": member,
      "PUT /cart/items/7": () => new Promise((resolve) => {
        save = () => resolve(twoLines);
      }),
    },
    cookie: "nexload_sid_set=1",
  });

  await page.act(({ drawer }) => drawer.lines[0]?.setQuantity(5));
  assert.deepEqual(page.now.drawer.lines.map(({ isPending, item }) => [item.quantity, isPending]), [[5, true], [1, false]]);
  await page.act(({ drawer }) => drawer.checkout.run());
  assert.deepEqual(page.now.steps, []);
  await page.act(() => save());

  assert.deepEqual(page.now.steps, ["closed"]);
  assert.deepEqual(page.router, ["push /checkout"]);
  await page.close();
});

test("a refused quantity shows its reason at its own line until the next change of that line", async () => {
  let isRefused = true;
  const page = await run({
    answers: {
      "DELETE /cart/items/70": oneLine,
      "PUT /cart/items/7": () => (isRefused ? refusal(409, "CONFLICT", "درخواست با وضعیت فعلی سازگار نیست.") : twoLines),
    },
  });

  await page.act(({ drawer }) => drawer.lines[0]?.setQuantity(9));
  assert.deepEqual(page.now.drawer.lines.map(({ error }) => error), ["این تعداد از این مدل موجود نیست.", null]);
  assert.equal(page.now.drawer.lines[0]?.item.quantity, 2);
  isRefused = false;
  await page.act(({ drawer }) => drawer.lines[0]?.setQuantity(2));
  assert.deepEqual(page.now.drawer.lines.map(({ error }) => error), [null, null]);
  await page.act(({ drawer }) => drawer.lines[0]?.remove());

  assert.deepEqual(page.now.drawer.lines.map(({ item }) => item.id), [80]);
  await page.close();
});
