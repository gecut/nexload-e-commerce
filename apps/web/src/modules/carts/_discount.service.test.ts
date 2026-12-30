import assert from "node:assert/strict";
import test from "node:test";

import type { CartData } from "./_state.types";

import {
  cartDiscountFromError,
  cartDiscountFromQuote,
  type CartQuote,
  cartQuoteKey,
  currentCartDiscount,
  requestCartDiscount,
} from "./_discount.service";

// Literal fixtures with only the fields the helpers read; the casts stand in for the full contract output.
function cart(subtotal: number, quantities: Array<[number, number]>): CartData {
  return {
    id: "cart-1",
    items: quantities.map(([variantId, quantity]) => ({
      quantity,
      variant: { id: variantId },
    })),
    subtotal,
  } as unknown as CartData;
}

const pricedCart = cart(1_000_000, [[7, 1]]);
const pricedKey = cartQuoteKey(pricedCart);

function quote(
  status: "applied" | "not-applied" | "rejected",
  discountedSubtotal: number,
  priced: CartData = pricedCart,
): CartQuote {
  return {
    ...priced,
    discountedSubtotal,
    discountResult: { status },
  } as unknown as CartQuote;
}

test("the quote key changes with a line quantity", () => {
  assert.notEqual(
    cartQuoteKey(cart(1_000_000, [[7, 1]])),
    cartQuoteKey(cart(1_000_000, [[7, 2]])),
  );
});

test("the quote key changes with the subtotal", () => {
  assert.notEqual(
    cartQuoteKey(cart(1_000_000, [[7, 1]])),
    cartQuoteKey(cart(1_100_000, [[7, 1]])),
  );
});

test("an applied quote keeps the code it was requested with", () => {
  assert.deepEqual(cartDiscountFromQuote("OFF10", quote("applied", 900_000)), {
    applied: { code: "OFF10", discountedSubtotal: 900_000 },
    cartKey: pricedKey,
    feedback: { text: "کد تخفیف با موفقیت اعمال شد.", tone: "success" },
  });
});

test("a rejected quote applies nothing and answers in the danger tone", () => {
  assert.deepEqual(
    cartDiscountFromQuote("OFF10", quote("rejected", 1_000_000)),
    {
      applied: null,
      cartKey: pricedKey,
      feedback: {
        text: "این کد تخفیف برای سبد فعلی قابل استفاده نیست.",
        tone: "danger",
      },
    },
  );
});

test("a failed quote request without an applied code answers in the danger tone", () => {
  assert.deepEqual(cartDiscountFromError("مورد درخواستی پیدا نشد.", "k2"), {
    applied: null,
    cartKey: "k2",
    feedback: { text: "مورد درخواستی پیدا نشد.", tone: "danger" },
  });
});

test("a quote for another cart is not shown", () => {
  const discount = cartDiscountFromQuote("OFF10", quote("applied", 900_000));

  assert.equal(
    currentCartDiscount(discount, cartQuoteKey(cart(1_000_000, [[7, 2]]))),
    null,
  );
});

test("a quote for the same cart is shown", () => {
  const discount = cartDiscountFromQuote("OFF10", quote("applied", 900_000));

  assert.equal(currentCartDiscount(discount, pricedKey), discount);
});

test("a pending line change reaches the server before the quote is requested", async () => {
  // The shopper changed the line from 1 to 3; the optimistic cart shows 3 before the server confirms it.
  const visible = cart(3_000_000, [[7, 3]]);
  const calls: string[] = [];
  let serverCart = cart(1_000_000, [[7, 1]]);

  const discount = await requestCartDiscount("OFF10", cartQuoteKey(visible), {
    applied: null,
    flushPendingUpdates: async () => {
      calls.push("flush");
      serverCart = visible;
    },
    quote: async () => {
      calls.push("quote");

      return quote("applied", 2_700_000, serverCart);
    },
    readableError: () => "خطا",
  });

  assert.deepEqual(calls, ["flush", "quote"]);
  assert.equal(
    currentCartDiscount(discount, cartQuoteKey(visible))?.applied
      ?.discountedSubtotal,
    2_700_000,
  );
});

test("a quote of the old quantities is not shown for the optimistic cart", async () => {
  const visible = cart(3_000_000, [[7, 3]]);

  // The line request has not changed the server cart, so the server prices quantity 1.
  const discount = await requestCartDiscount("OFF10", cartQuoteKey(visible), {
    applied: null,
    flushPendingUpdates: async () => {},
    quote: async () => quote("applied", 900_000, cart(1_000_000, [[7, 1]])),
    readableError: () => "خطا",
  });

  assert.equal(currentCartDiscount(discount, cartQuoteKey(visible)), null);
});

test("a failed flush or quote answers in the danger tone for the visible cart", async () => {
  const visible = cart(3_000_000, [[7, 3]]);

  const discount = await requestCartDiscount("OFF10", cartQuoteKey(visible), {
    applied: null,
    flushPendingUpdates: async () => {},
    quote: async () => {
      throw new Error("offline");
    },
    readableError: () => "اتصال برقرار نشد.",
  });

  assert.deepEqual(currentCartDiscount(discount, cartQuoteKey(visible)), {
    applied: null,
    cartKey: cartQuoteKey(visible),
    feedback: { text: "اتصال برقرار نشد.", tone: "danger" },
  });
});

test("a quote without a code tells that the code was taken off", async () => {
  const discount = await requestCartDiscount(null, pricedKey, {
    applied: null,
    flushPendingUpdates: async () => {},
    quote: async () => quote("not-applied", 1_000_000),
    readableError: () => "خطا",
  });

  assert.deepEqual(discount, { applied: null, cartKey: pricedKey, feedback: { text: "کد تخفیف حذف شد.", tone: "success" } });
});
