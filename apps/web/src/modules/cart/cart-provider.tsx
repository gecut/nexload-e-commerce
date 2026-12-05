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

import { api, readableApiError } from "@/shared/lib/api.client";
import { signedOutEvent } from "@/shared/lib/signed-out";

import { useCartDrawerState } from "./_cart-drawer-state";
import {
  type CartAction,
  type CartData,
  type CartItemData,
  type CartItemId,
  cartReducer,
  type CartStatus,
  itemCount as countItems,
  initialCartState,
  pendingVariantIds,
  quantityOf,
  type VariantId,
  visibleCart,
} from "./_cart-state";
import { createLineQueue, type LineQueue } from "./_cart-sync";

export type { CartData, CartItemData, CartItemId, VariantId } from "./_cart-state";

export type AddItemInput = {
  product?: CartItemData["product"];
  productTitle?: string;
  /** The number of units to add to the current quantity. */
  quantity: number;
  unitPrice?: number;
  variantId: VariantId;
  variantTitle?: string;
};

type CartContextValue = {
  addItem: (input: AddItemInput) => Promise<void>;
  cart: CartData | null;
  /** The drawer's `finalFocus`: the opener, or its replacement once it unmounted. */
  cartFinalFocus: () => HTMLElement | true;
  clearCart: () => Promise<void>;
  closeCart: (options?: { isNavigating?: boolean }) => void;
  error: string | null;
  flushPendingUpdates: () => Promise<void>;
  isEmpty: boolean;
  isLoading: boolean;
  isOpen: boolean;
  itemCount: number;
  openCart: () => void;
  pendingItemIds: Set<VariantId | CartItemId | "all">;
  refreshCart: () => Promise<void>;
  removeItem: (itemId: CartItemId, variantId?: VariantId) => Promise<void>;
  status: CartStatus;
  updateQuantity: (
    variantId: VariantId,
    nextQuantity: number,
    itemId?: CartItemId,
  ) => Promise<void>;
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

  const queueRef = useRef<LineQueue | null>(null);

  // `cart.setItem` keeps its absolute-quantity contract; quantity 0 removes the confirmed line.
  const send = useCallback(async (variantId: VariantId, quantity: number): Promise<CartData> => {
    const known = serverCartRef.current ?? stateRef.current.cart ?? { id: "", items: [], subtotal: 0 };
    let result: CartData;

    if (quantity > 0) {
      result = await api.cart.setItem({ quantity, variantId });
    } else {
      const line = known.items.find((item) => item.variant.id === variantId);

      // The line was never confirmed by the server, so there is nothing to remove.
      if (!line) return known;
      result = await api.cart.removeItem({ itemId: line.id });
    }

    serverCartRef.current = result;

    return result;
  }, []);

  const lineQueue = useCallback(() => {
    queueRef.current ??= createLineQueue(send);

    return queueRef.current;
  }, [send]);

  const loadCart = useCallback((): Promise<boolean> => {
    loadingRef.current ??= api.cart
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

  const setLine = useCallback(
    async (variantId: VariantId, quantity: number) => {
      sequenceRef.current += 1;
      const sequence = sequenceRef.current;
      const target = Math.max(0, quantity);
      apply({ quantity: target, sequence, type: "quantity-requested", variantId });

      try {
        const result = await lineQueue().enqueue(variantId, target, sequence);
        apply({ cart: result.cart, sequence: result.sequence, type: "server-confirmed", variantId });
      } catch (err) {
        apply({ message: readableApiError(err), sequence, type: "request-failed", variantId });
      }
    },
    [apply, lineQueue],
  );

  const addItem = useCallback(
    async (input: AddItemInput) => {
      openCart();
      if (!(await ensureReady())) return;
      await setLine(input.variantId, quantityOf(stateRef.current, input.variantId) + input.quantity);
    },
    [ensureReady, openCart, setLine],
  );

  const updateQuantity = useCallback(
    async (variantId: VariantId, nextQuantity: number) => {
      if (!(await ensureReady())) return;
      await setLine(variantId, nextQuantity);
    },
    [ensureReady, setLine],
  );

  const removeItem = useCallback(
    async (itemId: CartItemId, variantId?: VariantId) => {
      const resolvedVariantId =
        variantId ?? stateRef.current.cart?.items.find((item) => item.id === itemId)?.variant.id;

      if (resolvedVariantId === undefined) return;
      await setLine(resolvedVariantId, 0);
    },
    [setLine],
  );

  const flushPendingUpdates = useCallback(() => lineQueue().drain(), [lineQueue]);

  const clearCart = useCallback(async () => {
    setIsClearing(true);

    try {
      await lineQueue().drain();
      const cart = await api.cart.clear({});
      apply({ cart, type: "replaced" });
    } catch (err) {
      // `load-failed` keeps a known cart and only records the error.
      apply({ message: readableApiError(err), type: "load-failed" });
    } finally {
      setIsClearing(false);
    }
  }, [apply, lineQueue]);

  const cart = useMemo(() => visibleCart(state), [state]);
  const itemCount = useMemo(() => countItems(state), [state]);
  // The reducer's pending requests are the one source; "all" marks a running `clearCart`.
  const pendingItemIds = useMemo(
    () => new Set<VariantId | CartItemId | "all">([...pendingVariantIds(state), ...(isClearing ? ["all" as const] : [])]),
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
