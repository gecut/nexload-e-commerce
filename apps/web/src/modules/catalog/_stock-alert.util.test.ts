import assert from "node:assert/strict";
import test from "node:test";

import { ORPCError } from "@orpc/client";

import { stockAlertExplanation, stockAlertRefusal, stockAlertRefusalText, stockAlertView } from "./_stock-alert.util";

test("an unknown or failed list never reads as «no request»", () => {
  assert.equal(stockAlertView({ kind: "loading" }, 13), "checking");
  assert.equal(stockAlertView({ kind: "failed" }, 13), "failed");
});

test("a guest can ask, a member sees the request of this variant only", () => {
  const ready = { kind: "ready", variantIds: new Set([13]) } as const;

  assert.equal(stockAlertView({ kind: "guest" }, 13), "idle");
  assert.equal(stockAlertView(ready, 13), "waiting");
  assert.equal(stockAlertView(ready, 14), "idle");
});

test("each refusal reason has its own text", () => {
  const texts = (["in-stock", "not-offered", "too-many"] as const).map((reason) => {
    const refusal = stockAlertRefusal(new ORPCError("CONFLICT", { data: { reason }, defined: true }));

    assert.equal(refusal, reason);

    return stockAlertRefusalText(reason);
  });

  assert.equal(new Set(texts).size, 3);
});

test("another failure is no refusal", () => {
  assert.equal(stockAlertRefusal(new TypeError("fetch failed")), null);
  assert.equal(stockAlertRefusal(new ORPCError("RATE_LIMITED", { defined: true })), null);
  assert.equal(stockAlertRefusal(new ORPCError("CONFLICT", { data: { reason: "new-reason" } })), null);
  assert.equal(stockAlertRefusal(new ORPCError("CONFLICT")), null);
});

test("after the shop stopped offering, no variant can be asked for", () => {
  assert.equal(stockAlertView({ kind: "not-offered" }, 13), "not-offered");
});

test("each state is explained, and a request never sounds like a reservation", () => {
  const offer = "وقتی این مدل موجود شد، پیامک می‌فرستیم. این درخواست، کالا را برای شما رزرو نمی‌کند.";

  assert.equal(stockAlertExplanation("idle"), offer);
  // Nothing is known yet, so it promises nothing about a request of before.
  assert.equal(stockAlertExplanation("checking"), offer);
  assert.equal(
    stockAlertExplanation("waiting"),
    "درخواست شما ثبت است؛ با موجود شدن، پیامک می‌فرستیم. این درخواست، کالا را برای شما رزرو نمی‌کند.",
  );
  assert.equal(
    stockAlertExplanation("failed"),
    "ارتباط با فروشگاه برقرار نشد و نمی‌دانیم برای این مدل درخواستی دارید یا نه.",
  );
  assert.equal(stockAlertExplanation("not-offered"), "فعلاً نمی‌توانیم با پیامک خبر بدهیم، پس درخواستی ثبت نشد.");
});
