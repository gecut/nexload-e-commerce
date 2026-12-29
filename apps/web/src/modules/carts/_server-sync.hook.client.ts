"use client";

import { type RefObject, useCallback, useEffect, useRef } from "react";

import { signedInEvent, signedOutEvent } from "@/shared/lib";
import { browserApi, readableApiError, visitorHint } from "@/shared/lib/client";

import type {
  CartAction,
  CartData,
  CartState,
  CartVariantId,
} from "./_state.service";

import { type CartLineQueue, createCartLineQueue } from "./_sync.service";

const emptyCart: CartData = { id: "", items: [], subtotal: 0 };

export type CartServerSyncInput = {
  apply: (action: CartAction) => void;
  /** The newest cart the API returned; `send` reads line ids from it, ahead of the reducer. */
  serverCartRef: RefObject<CartData | null>;
  /** Mirrors the reducer state synchronously. */
  stateRef: RefObject<CartState>;
};

/** Server sync of the cart: the line queue, the first load, the signed-out reset and the seed. */
export function useCartServerSync({
  apply,
  serverCartRef,
  stateRef,
}: CartServerSyncInput) {
  const loadingRef = useRef<Promise<boolean> | null>(null);
  const queueRef = useRef<CartLineQueue | null>(null);

  // `cart.setItem` keeps its absolute-quantity contract; quantity 0 removes the confirmed line.
  const send = useCallback(
    async (variantId: CartVariantId, quantity: number): Promise<CartData> => {
      const known = serverCartRef.current ??
        stateRef.current.cart ?? { id: "", items: [], subtotal: 0 };
      let result: CartData;

      if (quantity > 0) {
        result = await browserApi.cart.setItem({ quantity, variantId });
      } else {
        const line = known.items.find((item) => item.variant.id === variantId);

        // The line was never confirmed by the server, so there is nothing to remove.
        if (!line) return known;
        result = await browserApi.cart.removeItem({ itemId: line.id });
      }

      serverCartRef.current = result;

      return result;
    },
    [serverCartRef, stateRef],
  );

  const lineQueue = useCallback(() => {
    queueRef.current ??= createCartLineQueue(send);

    return queueRef.current;
  }, [send]);

  const loadCart = useCallback((): Promise<boolean> => {
    loadingRef.current ??= browserApi.cart
      .get({})
      .then((cart) => {
        apply({ cart, type: "replaced" });

        return true;
      })
      .catch((err: unknown) => {
        apply({ message: readableApiError(err), type: "load-failed" });

        return false;
      })
      .finally(() => {
        loadingRef.current = null;
      });

    return loadingRef.current;
  }, [apply]);

  const refreshCart = useCallback(async () => {
    await loadCart();
  }, [loadCart]);

  // A member cart outlives its session in this tab: forget it and load the visitor's cart again. A 401 from that
  // load fires the event while `loadCart` is still in flight, so it joins the same load instead of looping.
  useEffect(() => {
    const forgetCart = () => {
      serverCartRef.current = null;
      apply({ type: "reset" });
      void loadCart();
    };
    window.addEventListener(signedOutEvent, forgetCart);

    return () => window.removeEventListener(signedOutEvent, forgetCart);
  }, [apply, loadCart, serverCartRef]);

  // A sign-in merged the guest cart into the member cart on the server: its line ids changed, so the
  // guest copy must not drive another absolute-quantity write. Load the merged cart over it; no reset,
  // so the lines do not flash empty.
  useEffect(() => {
    const loadMemberCart = () => {
      serverCartRef.current = null;
      void loadCart();
    };
    window.addEventListener(signedInEvent, loadMemberCart);

    return () => window.removeEventListener(signedInEvent, loadMemberCart);
  }, [loadCart, serverCartRef]);

  // An absolute quantity computed from an unknown server cart would overwrite its lines, so load it first.
  const ensureReady = useCallback(
    async () => stateRef.current.status === "ready" || loadCart(),
    [loadCart, stateRef],
  );

  const seed = useCallback(
    (cart: CartData | null) => {
      // A seed that streams in after the cart became ready is stale; its cart or its error would overwrite newer state.
      if (stateRef.current.status === "ready") return;
      // A `null` seed carries no error, so it takes the generic API failure copy.
      apply(
        cart
          ? { cart, type: "hydrated" }
          : { message: readableApiError(null), type: "load-failed" },
      );
    },
    [apply, stateRef],
  );

  /**
   * The first load of a page. A visitor without a session and without a guest cookie has no cart, and asking for one
   * would make the API create a guest for everybody who only looks.
   */
  const loadFirst = useCallback(() => {
    if (stateRef.current.status !== "idle") return;
    if (visitorHint(document.cookie).cart) void loadCart();
    else seed(emptyCart);
  }, [loadCart, seed, stateRef]);

  return { ensureReady, lineQueue, loadFirst, refreshCart, seed };
}
