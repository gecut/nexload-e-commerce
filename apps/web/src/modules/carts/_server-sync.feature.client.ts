"use client";

import { type RefObject, useCallback, useEffect, useRef } from "react";

import {
  browserApi,
  onOtherTab,
  onPageShown,
  readableApiError,
  tellOtherTabs,
  useSessionChange,
  visitorHint,
} from "@/shared/lib/client";

import type { CartAction, CartState } from "./_state.service";
import type { CartData, CartVariantId } from "./_state.types";

import { createCartLoader } from "./_loader.service";
import { createCartLineQueue } from "./_sync.service";

const emptyCart: CartData = { id: "", items: [], subtotal: 0 };

export type CartServerSyncInput = {
  apply: (action: CartAction) => void;
  /** The newest cart the API returned; `sendLine` reads line ids from it, ahead of the reducer. */
  serverCartRef: RefObject<CartData | null>;
  /** Mirrors the reducer state synchronously. */
  stateRef: RefObject<CartState>;
};

/**
 * A visitor without a session and without a guest cookie has no cart, and asking for one would make the API create a
 * guest for everybody who only looks, or who just signed out.
 */
async function readCart(): Promise<CartData> {
  return visitorHint(document.cookie).cart ? browserApi.cart.get({}) : emptyCart;
}

/** The calls of one cart. Each change makes a read on its way outdated and is told to the other tabs. */
function createServerCart({ apply, serverCartRef, stateRef }: CartServerSyncInput) {
  const lineQueue = createCartLineQueue(sendLine);
  const loader = createCartLoader({
    apply,
    drain: () => lineQueue.drain(),
    isShown: () => document.visibilityState === "visible",
    now: () => Date.now(),
    read: readCart,
    readableError: readableApiError,
  });

  async function change(call: () => Promise<CartData>): Promise<CartData> {
    loader.changing();
    const cart = await call();

    serverCartRef.current = cart;
    tellOtherTabs("cart");

    return cart;
  }

  // `cart.setItem` keeps its absolute-quantity contract; quantity 0 removes the confirmed line.
  async function sendLine(variantId: CartVariantId, quantity: number): Promise<CartData> {
    if (quantity > 0) return change(() => browserApi.cart.setItem({ quantity, variantId }));
    const known = serverCartRef.current ?? stateRef.current.cart ?? emptyCart;
    const line = known.items.find((item) => item.variant.id === variantId);

    // The line was never confirmed by the server, so there is nothing to remove.
    return line ? change(() => browserApi.cart.removeItem({ itemId: line.id })) : known;
  }

  async function clear(): Promise<CartData> {
    const cart = await change(() => browserApi.cart.clear({}));

    // It runs beside the line queue, so a read that began meanwhile may still answer with the old lines.
    loader.changing();

    return cart;
  }

  return { clear, lineQueue, loader };
}

/** Server sync of the cart: its calls, the first load, the seed, the other tabs, and a sign-in or sign-out. */
export function useCartServerSync({
  apply,
  serverCartRef,
  stateRef,
}: CartServerSyncInput) {
  const serverCartCallsRef = useRef<ReturnType<typeof createServerCart> | null>(null);
  const calls = useCallback(() => {
    serverCartCallsRef.current ??= createServerCart({ apply, serverCartRef, stateRef });

    return serverCartCallsRef.current;
  }, [apply, serverCartRef, stateRef]);

  /** Reads the cart again after something that changed it outside of this provider, such as an order. */
  const refreshCart = useCallback(async () => {
    // Before the read: the page may be on its way to the payment gateway.
    tellOtherTabs("cart");
    calls().loader.changedElsewhere();
    await calls().loader.load();
  }, [calls]);

  useSessionChange(useCallback((change) => {
    serverCartRef.current = null;
    // A member cart outlives its session in this tab: forget it. A sign-in merged the guest cart into the member cart on
    // the server: its line ids changed, so the guest copy must not drive another write, but its lines need not flash empty.
    if (change === "signed-out") apply({ type: "reset" });
    calls().loader.changedElsewhere();
  }, [apply, calls, serverCartRef]));

  useEffect(() => {
    const { loader } = calls();
    const leaveTabs = onOtherTab("cart", loader.changedElsewhere);
    const leavePage = onPageShown(loader.pageShown);

    return () => {
      leaveTabs();
      leavePage();
    };
  }, [calls]);

  // An absolute quantity computed from an unknown or outdated cart would overwrite its lines, so load it first.
  const ensureReady = useCallback(
    async () => (stateRef.current.status === "ready" && calls().loader.isFresh()) || calls().loader.load(),
    [calls, stateRef],
  );

  const seed = useCallback(
    (cart: CartData | null) => {
      // A seed that streams in after the cart became ready is stale; its cart or its error would overwrite newer state.
      if (stateRef.current.status === "ready") return;
      if (cart) {
        calls().loader.seeded();
        apply({ cart, type: "hydrated" });
      } else {
        // A `null` seed carries no error, so it takes the generic API failure copy.
        apply({ message: readableApiError(null), type: "load-failed" });
      }
    },
    [apply, calls, stateRef],
  );

  /** The first load of a page. */
  const loadFirst = useCallback(() => {
    if (stateRef.current.status !== "idle") return;
    if (visitorHint(document.cookie).cart) void calls().loader.load();
    else seed(emptyCart);
  }, [calls, seed, stateRef]);

  const clear = useCallback(() => calls().clear(), [calls]);
  const lineQueue = useCallback(() => calls().lineQueue, [calls]);

  return { clear, ensureReady, lineQueue, loadFirst, refreshCart, seed };
}
