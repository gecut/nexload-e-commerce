import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { money } from "@nexload-sdk/persian";

import { assertZibalAmount, interpretZibalInquiryStatus, interpretZibalVerify, redactZibal } from "./_zibal-result.util";

describe("interpretZibalVerify", () => {
  test("100 with an amount is paid", () => {
    const result = interpretZibalVerify({ amount: 120000, refNumber: 7, result: 100, status: 1 });

    assert.equal(result.status, "paid");
    assert.deepEqual(result.verifiedAmount, money(120000, "IRR"));
    assert.equal(result.refNumber, "7");
  });

  test("201 with an amount is already verified", () => {
    const result = interpretZibalVerify({ amount: 120000, result: 201 });

    assert.equal(result.status, "already-verified");
    assert.deepEqual(result.verifiedAmount, money(120000, "IRR"));
  });

  test("100 or 201 without a safe-integer amount is retryable", () => {
    for (const body of [{ result: 201 }, { result: 100 }, { amount: 1.5, result: 100 }, { amount: "120000", result: 100 }, { amount: 2 ** 60, result: 201 }, { amount: 0, result: 100 }]) {
      assert.equal(interpretZibalVerify(body).status, "retryable", JSON.stringify(body));
    }
  });

  test("202 maps the status", () => {
    assert.equal(interpretZibalVerify({ result: 202, status: 3 }).status, "cancelled");
    assert.equal(interpretZibalVerify({ result: 202, status: -1 }).status, "pending");
    assert.equal(interpretZibalVerify({ result: 202, status: 5 }).status, "failed");
    assert.equal(interpretZibalVerify({ result: 202 }).status, "failed");
  });

  test("a refusal result throws its code", () => {
    for (const result of [102, 103, 104, 115, 203, 999]) {
      assert.throws(() => interpretZibalVerify({ result }), { code: `ZIBAL_VERIFY_${result}` });
    }
  });

  test("a body without a result throws", () => {
    assert.throws(() => interpretZibalVerify({}), { code: "ZIBAL_RESPONSE_INVALID" });
    assert.throws(() => interpretZibalVerify(null), { code: "ZIBAL_RESPONSE_INVALID" });
    assert.throws(() => interpretZibalVerify([]), { code: "ZIBAL_RESPONSE_INVALID" });
  });

  test("an error carries a code and no response body", () => {
    try {
      interpretZibalVerify({ message: "secret-merchant-detail", result: 203 });
      assert.fail("expected throw");
    } catch (error) {
      assert.equal((error as Error).message, "ZIBAL_VERIFY_203");
    }
  });
});

describe("interpretZibalInquiryStatus", () => {
  test("status 1 with an amount is already verified", () => {
    const result = interpretZibalInquiryStatus({ amount: 120000, result: 100, status: 1 });

    assert.ok(result !== "verify");
    assert.equal(result.status, "already-verified");
    assert.deepEqual(result.verifiedAmount, money(120000, "IRR"));
  });

  test("status 1 without an amount is retryable", () => {
    assert.deepEqual(interpretZibalInquiryStatus({ result: 100, status: 1 }), { status: "retryable" });
  });

  test("status 2 asks for a verify", () => {
    assert.equal(interpretZibalInquiryStatus({ amount: 120000, result: 100, status: 2 }), "verify");
  });

  test("other statuses", () => {
    assert.deepEqual(interpretZibalInquiryStatus({ result: 100, status: -1 }), { status: "pending" });
    assert.deepEqual(interpretZibalInquiryStatus({ result: 100, status: 3 }), { status: "cancelled" });
    assert.deepEqual(interpretZibalInquiryStatus({ result: 100, status: 5 }), { failureCode: "ZIBAL_STATUS_5", status: "failed" });
  });

  test("an answer without a numeric status throws", () => {
    assert.throws(() => interpretZibalInquiryStatus({ result: 100 }), { code: "ZIBAL_RESPONSE_INVALID" });
  });

  test("a non-100 result throws", () => {
    assert.throws(() => interpretZibalInquiryStatus({ result: 203 }), { code: "ZIBAL_INQUIRY_203" });
  });
});

describe("assertZibalAmount", () => {
  test("accepts the bounds", () => {
    assertZibalAmount(1_000);
    assertZibalAmount(4_000_000_000);
  });

  test("rejects outside the bounds and non-integers", () => {
    for (const value of [999, 4_000_000_001, 1500.5, Number.NaN]) {
      assert.throws(() => assertZibalAmount(value), { code: "ZIBAL_AMOUNT_OUT_OF_RANGE" });
    }
  });
});

describe("redactZibal", () => {
  test("keeps only result, status, refNumber and cardNumber", () => {
    assert.deepEqual(
      redactZibal({ cardNumber: "6219****1234", merchant: "m-1", orderId: "a", result: 100, status: 1 }),
      { cardNumber: "6219****1234", result: 100, status: 1 },
    );
    assert.deepEqual(redactZibal("x"), {});
  });
});
