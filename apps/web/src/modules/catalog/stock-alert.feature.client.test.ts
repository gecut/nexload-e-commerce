import assert from "node:assert/strict";
import test from "node:test";

import { refusal, runFeature } from "@test/run-feature";

import { signedInEvent } from "@/shared/lib";

import type * as StockAlertFeature from "./stock-alert.feature.client";

const member = "nexload_sid_set=1";
const me = { displayName: null, id: 1, phone: "+989120000000", requiresProfileCompletion: false };
const conflict = (reason: string) => Response.json(
  { code: "CONFLICT", data: { reason }, defined: true, message: "تداخل", status: 409 },
  { status: 409 },
);
let tabs = 0;

/** The requests live as long as the tab of the visitor, so each test opens a tab of its own. */
async function openTab() {
  const listeners = new Map<string, () => void>();
  const tab = { addEventListener: (name: string, listener: () => void) => void listeners.set(name, listener) };

  tabs += 1;
  Object.defineProperty(globalThis, "window", { configurable: true, value: tab });
  const { useStockAlert } = await import(`./stock-alert.feature.client.ts?tab=${tabs}`) as typeof StockAlertFeature;

  Reflect.deleteProperty(globalThis, "window");

  return { signIn: () => listeners.get(signedInEvent)?.(), useStockAlert };
}

async function run(answers: Record<string, unknown>, cookie = member) {
  const { signIn, useStockAlert } = await openTab();
  const told: string[] = [];
  const page = await runFeature(
    () => useStockAlert(13, { onInStock: () => void told.push("in-stock"), onOfferGone: () => void told.push("offer-gone") }),
    { answers: { "GET /auth/me": me, ...answers }, cookie },
  );
  const asked = () => page.calls.map(({ method, path }) => `${method} ${path}`).filter((call) => call !== "GET /auth/me");

  return { asked, page, signIn, told };
}

test("a member asks for the message and takes the request back with the same button", async () => {
  const { asked, page } = await run({
    "DELETE /stock-alerts/13": { variantIds: [] },
    "GET /stock-alerts": { variantIds: [] },
    "POST /stock-alerts": { variantIds: [13] },
  });

  assert.equal(page.now.view, "idle");
  await page.act(({ press }) => press());
  assert.equal(page.now.view, "waiting");
  assert.equal(page.now.explanation, "درخواست شما ثبت است؛ با موجود شدن، پیامک می‌فرستیم. این درخواست، کالا را برای شما رزرو نمی‌کند.");
  // The line under the button tells that the request is there, so no message repeats it.
  assert.equal(page.now.notice, null);
  await page.act(({ press }) => press());

  assert.equal(page.now.view, "idle");
  assert.deepEqual(page.now.notice, { text: "درخواست شما لغو شد.", tone: "success" });
  assert.equal(page.now.isPending, false);
  assert.deepEqual(asked(), ["GET /stock-alerts", "POST /stock-alerts", "DELETE /stock-alerts/13"]);
  assert.deepEqual(page.calls.find(({ method }) => method === "POST")?.body, { variantId: 13 });
  await page.close();
});

test("a guest is asked to sign in, and the request is sent after that", async () => {
  let variantIds: number[] = [];
  const { asked, page, signIn } = await run({
    "GET /stock-alerts": () => ({ variantIds }),
    "POST /stock-alerts": () => {
      variantIds = [13];

      return { variantIds };
    },
  }, "");

  await page.act(({ press }) => press());
  assert.deepEqual(page.gates.map(({ reason }) => reason), ["stock-alert"]);
  assert.deepEqual(page.calls, []);
  assert.equal(page.now.isPending, false);
  document.cookie = member;
  await page.act(() => {
    signIn();
    page.gates[0]?.onSignedIn();
  });

  assert.equal(page.now.view, "waiting");
  assert.equal(asked().filter((call) => call === "POST /stock-alerts").length, 1);
  assert.equal(page.gates.length, 1);
  await page.close();
});

test("a model that came back meanwhile is told, so the page can show the purchase", async () => {
  const { page, told } = await run({ "GET /stock-alerts": { variantIds: [] }, "POST /stock-alerts": conflict("in-stock") });

  await page.act(({ press }) => press());

  assert.deepEqual(told, ["in-stock"]);
  assert.deepEqual(page.now.notice, {
    text: "این مدل همین حالا موجود است و می‌توانید آن را بخرید. اگر دکمه خرید را نمی‌بینید، صفحه را دوباره باز کنید.",
    tone: "warning",
  });
  await page.close();
});

test("when the shop stopped sending messages the offer goes away for good", async () => {
  const { page, told } = await run({ "GET /stock-alerts": { variantIds: [] }, "POST /stock-alerts": conflict("not-offered") });

  await page.act(({ press }) => press());
  assert.equal(page.now.view, "not-offered");
  assert.equal(page.now.explanation, "فعلاً نمی‌توانیم با پیامک خبر بدهیم، پس درخواستی ثبت نشد.");
  assert.deepEqual(told, ["offer-gone"]);
  assert.equal(page.now.notice, null);
  await page.act(({ press }) => press());

  assert.equal(page.calls.filter(({ method }) => method === "POST").length, 1);
  await page.close();
});

test("an unknown list is not «no request»: the press reads it again", async () => {
  let isDown = true;
  const { asked, page } = await run({
    "GET /stock-alerts": () => (isDown ? refusal(503, "SERVICE_UNAVAILABLE", "در دسترس نیست.") : { variantIds: [13] }),
  });

  assert.equal(page.now.view, "failed");
  isDown = false;
  await page.act(({ press }) => press());

  assert.equal(page.now.view, "waiting");
  assert.deepEqual(asked(), ["GET /stock-alerts", "GET /stock-alerts"]);
  await page.close();
});

test("a request that failed says so and can be pressed again", async () => {
  const { page, told } = await run({
    "GET /stock-alerts": { variantIds: [] },
    "POST /stock-alerts": refusal(503, "SERVICE_UNAVAILABLE", "بعداً دوباره امتحان کنید."),
  });

  await page.act(({ press }) => press());

  assert.deepEqual(page.now.notice, { text: "بعداً دوباره امتحان کنید.", tone: "danger" });
  assert.equal(page.now.view, "idle");
  assert.equal(page.now.isPending, false);
  assert.deepEqual(told, []);
  await page.close();
});

test("the button waits until the requests of the visitor are known", async () => {
  let answer: (list: unknown) => void = () => undefined;
  const { asked, page } = await run({ "GET /stock-alerts": () => new Promise((resolve) => (answer = resolve)) });

  assert.equal(page.now.view, "checking");
  assert.equal(page.now.isPending, true);
  await page.act(({ press }) => press());
  assert.deepEqual(asked(), ["GET /stock-alerts"]);
  await page.act(() => answer({ variantIds: [] }));

  assert.equal(page.now.isPending, false);
  await page.close();
});
