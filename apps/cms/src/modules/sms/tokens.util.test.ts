import assert from "node:assert/strict";
import test from "node:test";

import { buildSmsTokens, sanitizeToken } from "./tokens.util";

const ZWNJ = "‌";

test("a plain token never holds a space or a line break", () => {
  assert.equal(sanitizeToken(" پست  پیشتاز\n", "plain"), `پست${ZWNJ}پیشتاز`);
  assert.equal(/\s/u.test(sanitizeToken("NX 0000 1001", "plain")), false);
});

test("token10 keeps at most 4 spaces", () => {
  assert.equal(
    sanitizeToken("کلاه نقاب دار مشکی سایز بزرگ مردانه", "spaced10"),
    "کلاه نقاب دار مشکی سایز"
  );
});

test("token20 keeps at most 8 spaces", () => {
  assert.equal(
    sanitizeToken("a  b c d e f g h i j", "spaced20"),
    "a b c d e f g h i"
  );
});

test("every token kind is cut at 60 characters", () => {
  const long = "x".repeat(80);

  assert.equal(sanitizeToken(long, "plain").length, 60);
  assert.equal(sanitizeToken(long, "spaced10").length, 60);
  assert.equal(sanitizeToken(long, "spaced20").length, 60);
});

test("the shipped message carries number, tracking code and carrier", () => {
  assert.deepEqual(
    buildSmsTokens({
      carrier: "پست پیشتاز",
      key: "order-shipped",
      orderNumber: "NX-00001001",
      trackingCode: "12 34",
    }),
    { token: "NX-00001001", token10: "پست پیشتاز", token2: `12${ZWNJ}34` }
  );
});

test("a shipped order without a tracking code sends a dash", () => {
  const tokens = buildSmsTokens({
    carrier: "پست پیشتاز",
    key: "order-shipped",
    orderNumber: "NX-00001001",
    trackingCode: null,
  });

  assert.equal(tokens.token2, "-");
});

test("an amount is sent in Persian digits with grouping and no space", () => {
  assert.deepEqual(
    buildSmsTokens({ amount: 1_250_000, key: "admin-new-order", orderNumber: "NX-00001001" }),
    { token: "NX-00001001", token2: "۱٬۲۵۰٬۰۰۰" }
  );
});

test("the login code is the only token of the otp template", () => {
  assert.deepEqual(buildSmsTokens({ code: "123456", key: "otp" }), { token: "123456" });
});

test("an order status message carries only the order number", () => {
  assert.deepEqual(
    buildSmsTokens({ key: "payment-not-accepted", orderNumber: "NX-00001001" }),
    { token: "NX-00001001" }
  );
});

test("a low-stock alert carries the product name and a Persian quantity", () => {
  assert.deepEqual(
    buildSmsTokens({ key: "admin-low-stock", productName: "کلاه  مشکی", quantity: 1200 }),
    { token: "-", token10: "کلاه مشکی", token2: "۱٬۲۰۰" }
  );
});

test("a failing-sms alert carries the failed count in Persian digits", () => {
  assert.deepEqual(
    buildSmsTokens({ failedCount: 12, key: "admin-sms-failing" }),
    { token: "۱۲" }
  );
});

test("an inquiry alert carries the sender name", () => {
  assert.deepEqual(
    buildSmsTokens({ key: "admin-new-inquiry", senderName: "علی رضایی" }),
    { token: "-", token10: "علی رضایی" }
  );
});

test("a token that is empty after sanitizing becomes a dash", () => {
  assert.deepEqual(
    buildSmsTokens({ carrier: "  ", key: "order-shipped", orderNumber: "NX-1", trackingCode: " " }),
    { token: "NX-1", token10: "-", token2: "-" }
  );
});
