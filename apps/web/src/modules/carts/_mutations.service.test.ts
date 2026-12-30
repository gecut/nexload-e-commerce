import assert from "node:assert/strict";
import test from "node:test";

import { ORPCError } from "@orpc/client";

import { readableApiError } from "@/shared/lib/client";

import type { CartData } from "./_state.types";

import { createCartMutations } from "./_mutations.service";
import {
  type CartAction,
  cartReducer,
  type CartState,
  initialCartState,
} from "./_state.service";
import { createCartLineQueue } from "./_sync.service";

const outOfStock = new ORPCError("CONFLICT", {
  defined: true,
  message: "درخواست با وضعیت فعلی سازگار نیست.",
});
const emptyCart = {
  id: "cart-1",
  items: [],
  subtotal: 0,
} as unknown as CartData;

function mutations(options: {
  clear?: () => Promise<CartData>;
  /** `false`: the cart cannot be read. A promise: it is being read again. */
  ready?: boolean | Promise<boolean>;
  send?: () => Promise<CartData>;
  state?: CartState;
}) {
  let state: CartState = options.state ?? {
    ...initialCartState,
    cart: emptyCart,
    status: "ready",
  };
  let sequence = 0;
  const queue = createCartLineQueue(
    options.send ?? (() => Promise.resolve(emptyCart)),
  );

  return {
    cart: createCartMutations({
      apply: (action: CartAction) => {
        state = cartReducer(state, action);
      },
      clear: options.clear ?? (() => Promise.resolve(emptyCart)),
      ensureReady: () => Promise.resolve(options.ready ?? true),
      lineQueue: () => queue,
      nextSequence: () => ++sequence,
      onClearing: () => {},
      readableError: readableApiError,
      readState: () => state,
    }),
    state: () => state,
  };
}

test("an add over the stock says so after the rollback", async () => {
  const { cart, state } = mutations({ send: () => Promise.reject(outOfStock) });

  const outcome = await cart.addItem({ quantity: 1, variantId: 7 });

  assert.deepEqual(outcome, {
    message: "این تعداد از این مدل موجود نیست.",
    ok: false,
  });
  assert.deepEqual(state().pending, {});
});

test("any other refusal of a line answers the text of the API", async () => {
  const { cart } = mutations({
    send: () => Promise.reject(new ORPCError("RATE_LIMITED", { defined: true, message: "کمی بعد دوباره تلاش کنید." })),
  });

  assert.deepEqual(await cart.updateQuantity(7, 2), {
    message: "کمی بعد دوباره تلاش کنید.",
    ok: false,
  });
});

test("an accepted add answers ok", async () => {
  const { cart } = mutations({});

  assert.deepEqual(await cart.addItem({ quantity: 1, variantId: 7 }), {
    ok: true,
  });
});

test("a quantity change on a cart that could not load answers the load error", async () => {
  const { cart } = mutations({
    ready: false,
    state: {
      ...initialCartState,
      error: "ارتباط با سرویس فروشگاه برقرار نشد.",
      status: "error",
    },
  });

  assert.deepEqual(await cart.updateQuantity(7, 2), {
    message: "ارتباط با سرویس فروشگاه برقرار نشد.",
    ok: false,
  });
});

test("a clear the API rejects answers the readable failure", async () => {
  const { cart } = mutations({ clear: () => Promise.reject(outOfStock) });

  assert.deepEqual(await cart.clearCart(), {
    message: "درخواست با وضعیت فعلی سازگار نیست.",
    ok: false,
  });
});

test("a press on the quantity shows at once while the cart is read again, so the next press counts from it", async () => {
  const { cart, state } = mutations({ ready: new Promise(() => {}) });

  void cart.updateQuantity(7, 3);
  await Promise.resolve();

  assert.equal(state().pending[7]?.quantity, 3);
});

test("the checkout waits for an add that waits for the cart", async () => {
  let isRead = (_: boolean) => {};
  const sent: string[] = [];
  const { cart } = mutations({
    ready: new Promise((resolve) => { isRead = resolve; }),
    send: () => (sent.push("add"), Promise.resolve(emptyCart)),
  });

  void cart.addItem({ quantity: 1, variantId: 7 });
  const settled = cart.settled().then(() => sent.push("checkout"));

  isRead(true);
  await settled;

  assert.deepEqual(sent, ["add", "checkout"]);
});
