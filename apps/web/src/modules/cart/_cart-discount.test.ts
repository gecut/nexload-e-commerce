import assert from "node:assert/strict";
import test from "node:test";

import type { CartData } from "./_cart-state";

import { type CartQuote, cartQuoteKey, currentDiscount, discountFromError, discountFromQuote } from "./_cart-discount";

// Literal fixtures with only the fields the helpers read; the casts stand in for the full contract output.
function cart(subtotal: number, quantities: Array<[number, number]>): CartData {
  return {
    id: "cart-1",
    items: quantities.map(([variantId, quantity]) => ({ quantity, variant: { id: variantId } })),
    subtotal,
  } as unknown as CartData;
}

function quote(status: "applied" | "not-applied" | "rejected", discountedSubtotal: number): CartQuote {
  return { discountedSubtotal, discountResult: { status } } as unknown as CartQuote;
}

test("the quote key changes with a line quantity", () => {
  assert.notEqual(cartQuoteKey(cart(1_000_000, [[7, 1]])), cartQuoteKey(cart(1_000_000, [[7, 2]])));
});

test("the quote key changes with the subtotal", () => {
  assert.notEqual(cartQuoteKey(cart(1_000_000, [[7, 1]])), cartQuoteKey(cart(1_100_000, [[7, 1]])));
});

test("an applied quote keeps the code it was requested with", () => {
  assert.deepEqual(discountFromQuote("OFF10", quote("applied", 900_000), "k1"), {
    applied: { code: "OFF10", discountedSubtotal: 900_000 },
    cartKey: "k1",
    feedback: { text: "کد تخفیف با موفقیت اعمال شد.", tone: "success" },
  });
});

test("a rejected quote applies nothing and answers in the danger tone", () => {
  assert.deepEqual(discountFromQuote("OFF10", quote("rejected", 1_000_000), "k1"), {
    applied: null,
    cartKey: "k1",
    feedback: { text: "این کد تخفیف برای سبد فعلی قابل استفاده نیست.", tone: "danger" },
  });
});

test("a failed quote request drops the applied discount and answers in the danger tone", () => {
  assert.deepEqual(discountFromError("مورد درخواستی پیدا نشد.", "k2"), {
    applied: null,
    cartKey: "k2",
    feedback: { text: "مورد درخواستی پیدا نشد.", tone: "danger" },
  });
});

test("a quote for another cart is not shown", () => {
  const discount = discountFromQuote("OFF10", quote("applied", 900_000), "k1");

  assert.equal(currentDiscount(discount, "k2"), null);
});

test("a quote for the same cart is shown", () => {
  const discount = discountFromQuote("OFF10", quote("applied", 900_000), "k1");

  assert.equal(currentDiscount(discount, "k1"), discount);
});
