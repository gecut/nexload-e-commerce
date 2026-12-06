"use client";

import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
} from "react";

import { signedOutEvent } from "@/shared/lib";
import { browserApi, readableApiError } from "@/shared/lib/client";

import { useCartDrawerState } from "./_drawer-state.hook.client";
import {
  type CartAddItemInput,
  type CartMutations,
  type CartOutcome,
  createCartMutations,
} from "./_mutations.service";
import {
  type CartAction,
  type CartData,
  type CartItemId,
  cartPendingVariantIds,
  cartReducer,
  type CartStatus,
  type CartVariantId,
  cartItemCount as countItems,
  initialCartState,
  visibleCart,
} from "./_state.service";
import { type CartLineQueue, createCartLineQueue } from "./_sync.service";

export type { CartAddItemInput, CartOutcome } from "./_mutations.service";
export type { CartData, CartItemData, CartItemId, CartVariantId } from "./_state.service";

type CartContextValue = {
  addItem: (input: CartAddItemInput) => Promise<CartOutcome>;
  cart: CartData | null;
  /** The drawer's `finalFocus`: the opener, or its replacement once it unmounted. */
  cartFinalFocus: () => HTMLElement | true;
  clearCart: () => Promise<CartOutcome>;
  closeCart: (options?: { isNavigating?: boolean }) => void;
  error: string | null;
  flushPendingUpdates: () => Promise<void>;
  isEmpty: boolean;
  isLoading: boolean;
  isOpen: boolean;
  itemCount: number;
  openCart: () => void;
  pendingItemIds: Set<CartVariantId | CartItemId | "all">;
  refreshCart: () => Promise<void>;
  removeItem: (itemId: CartItemId, variantId?: CartVariantId) => Promise<CartOutcome>;
  status: CartStatus;
  updateQuantity: (
    variantId: CartVariantId,
    nextQuantity: number,
    itemId?: CartItemId,
  ) => Promise<CartOutcome>;
};

const CartContext = createContext<CartContextValue | null>(null);
const CartSeedContext = createContext<((cart: CartData | null) => void) | null>(null);

export type CartProviderProps = {
  children: ReactNode;
};

/** Holds the cart. It does not fetch on mount: `CartSeed` hands it the cart the server loaded. */
export function CartProvider({ children }: CartProviderProps) {
  const [state, dispatch] = useReducer(cartReducer, initialCartState);
  // Mirrors the reducer state synchronously, so two clicks in one frame read each other's quantity.
  const stateRef = useRef(state);
  // The newest cart the API returned; `send` reads line ids from it, ahead of the reducer.
  const serverCartRef = useRef<CartData | null>(null);
  const sequenceRef = useRef(0);
  const loadingRef = useRef<Promise<boolean> | null>(null);
  const [isClearing, setIsClearing] = useState(false);
  const { cartFinalFocus, closeCart, isOpen, openCart } = useCartDrawerState();

  const apply = useCallback((action: CartAction) => {
    const previous = stateRef.current;
    stateRef.current = cartReducer(previous, action);
    // The reducer ignores a late seed; the server-cart reference must ignore it too.
    if (action.type === "replaced" || (action.type === "hydrated" && stateRef.current !== previous)) {
      serverCartRef.current = action.cart;
    }
    dispatch(action);
  }, []);

  const queueRef = useRef<CartLineQueue | null>(null);

  // `cart.setItem` keeps its absolute-quantity contract; quantity 0 removes the confirmed line.
  const send = useCallback(async (variantId: CartVariantId, quantity: number): Promise<CartData> => {
    const known = serverCartRef.current ?? stateRef.current.cart ?? { id: "", items: [], subtotal: 0 };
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
  }, []);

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
  }, [apply, loadCart]);

  // An absolute quantity computed from an unknown server cart would overwrite its lines, so load it first.
  const ensureReady = useCallback(
    async () => stateRef.current.status === "ready" || loadCart(),
    [loadCart],
  );

  const seed = useCallback(
    (cart: CartData | null) => {
      // A seed that streams in after the cart became ready is stale; its cart or its error would overwrite newer state.
      if (stateRef.current.status === "ready") return;
      // A `null` seed carries no error, so it takes the generic API failure copy.
      apply(cart ? { cart, type: "hydrated" } : { message: readableApiError(null), type: "load-failed" });
    },
    [apply],
  );

  const mutationsRef = useRef<CartMutations | null>(null);
  // Created on the first mutation, like the line queue: every dependency reads refs or stable callbacks.
  const mutations = useCallback(() => {
    mutationsRef.current ??= createCartMutations({
      apply,
      clear: () => browserApi.cart.clear({}),
      ensureReady,
      lineQueue,
      nextSequence: () => (sequenceRef.current += 1),
      onClearing: setIsClearing,
      readableError: readableApiError,
      readState: () => stateRef.current,
    });

    return mutationsRef.current;
  }, [apply, ensureReady, lineQueue]);

  const addItem = useCallback(
    (input: CartAddItemInput) => {
      openCart();

      return mutations().addItem(input);
    },
    [mutations, openCart],
  );

  const updateQuantity = useCallback(
    (variantId: CartVariantId, nextQuantity: number) => mutations().updateQuantity(variantId, nextQuantity),
    [mutations],
  );

  const removeItem = useCallback(
    (itemId: CartItemId, variantId?: CartVariantId) => mutations().removeItem(itemId, variantId),
    [mutations],
  );

  const clearCart = useCallback(() => mutations().clearCart(), [mutations]);

  const flushPendingUpdates = useCallback(() => lineQueue().drain(), [lineQueue]);

  const cart = useMemo(() => visibleCart(state), [state]);
  const itemCount = useMemo(() => countItems(state), [state]);
  // The reducer's pending requests are the one source; "all" marks a running `clearCart`.
  const pendingItemIds = useMemo(
    () => new Set<CartVariantId | CartItemId | "all">([...cartPendingVariantIds(state), ...(isClearing ? ["all" as const] : [])]),
    [isClearing, state],
  );

  const value = useMemo<CartContextValue>(
    () => ({
      addItem,
      cart,
      cartFinalFocus,
      clearCart,
      closeCart,
      error: state.error,
      flushPendingUpdates,
      isEmpty: !cart || cart.items.length === 0,
      isLoading: state.status === "idle",
      isOpen,
      itemCount,
      openCart,
      pendingItemIds,
      refreshCart,
      removeItem,
      status: state.status,
      updateQuantity,
    }),
    [
      addItem,
      cart,
      cartFinalFocus,
      clearCart,
      closeCart,
      flushPendingUpdates,
      isOpen,
      itemCount,
      openCart,
      pendingItemIds,
      refreshCart,
      removeItem,
      state.error,
      state.status,
      updateQuantity,
    ],
  );

  return (
    <CartSeedContext.Provider value={seed}>
      <CartContext.Provider value={value}>{children}</CartContext.Provider>
    </CartSeedContext.Provider>
  );
}

export function useCart(): CartContextValue {
  const context = useContext(CartContext);

  if (!context) {
    throw new Error("useCart must be used within a CartProvider");
  }

  return context;
}

/** For `CartSeed` only: hands the server-loaded cart to the provider. */
export function useCartSeed(): (cart: CartData | null) => void {
  const seed = useContext(CartSeedContext);

  if (!seed) {
    throw new Error("useCartSeed must be used within a CartProvider");
  }

  return seed;
}
