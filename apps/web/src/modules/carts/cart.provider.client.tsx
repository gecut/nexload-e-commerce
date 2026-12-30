"use client";

import { usePathname } from "next/navigation";
import {
  createContext,
  type ReactNode,
  Suspense,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
} from "react";

import { readableApiError } from "@/shared/lib/client";

import type { CartData, CartItemId, CartStatus, CartVariantId } from "./_state.types";

import {
  type CartAddItemInput,
  type CartMutations,
  type CartOutcome,
  createCartMutations,
} from "./_mutations.service";
import { useCartServerSync } from "./_server-sync.feature.client";
import {
  type CartAction,
  cartItemCount,
  cartPendingVariantIds,
  cartReducer,
  initialCartState,
  visibleCart,
} from "./_state.service";

type CartContextValue = {
  /** Also opens the cart. */
  addItem: (input: CartAddItemInput) => Promise<CartOutcome>;
  cart: CartData | null;
  clearCart: () => Promise<CartOutcome>;
  error: string | null;
  flushPendingUpdates: () => Promise<void>;
  isEmpty: boolean;
  isLoading: boolean;
  itemCount: number;
  /** Shows the cart, in the way the look gave to `useCartOpener`. */
  openCart: () => void;
  pendingItemIds: Set<CartVariantId | CartItemId | "all">;
  refreshCart: () => Promise<void>;
  removeItem: (
    itemId: CartItemId,
    variantId?: CartVariantId,
  ) => Promise<CartOutcome>;
  status: CartStatus;
  updateQuantity: (
    variantId: CartVariantId,
    nextQuantity: number,
    itemId?: CartItemId,
  ) => Promise<CartOutcome>;
};

const CartContext = createContext<CartContextValue | null>(null);
/** What the cart module alone gives to the provider. */
const CartInputContext = createContext<{
  seed: (cart: CartData | null) => void;
  setOpener: (open: (() => void) | null) => void;
} | null>(null);

export type CartProviderProps = {
  children: ReactNode;
};

/**
 * Loads the cart once the page is alive, on every page but the cart, which brings it along (`useCartSeed`). It stands in a
 * boundary of its own, because `usePathname()` suspends in the shell of an unknown address.
 */
function FirstLoad({ load }: { load: () => void }) {
  const pathname = usePathname() as string | null;
  const isWanted = pathname !== null && pathname !== "/cart";

  useEffect(() => {
    if (isWanted) load();
  }, [isWanted, load]);

  return null;
}

/**
 * Holds the cart. The browser loads it, so that no page has to wait for a visitor's cookie and every public page can be
 * stored complete. The cart page alone seeds it from the server (`useCartSeed`).
 */
export function CartProvider({ children }: CartProviderProps) {
  const [state, dispatch] = useReducer(cartReducer, initialCartState);
  // Mirrors the reducer state synchronously, so two clicks in one frame read each other's quantity.
  const stateRef = useRef(state);
  // The newest cart the API returned; `sendLine` reads line ids from it, ahead of the reducer.
  const serverCartRef = useRef<CartData | null>(null);
  const sequenceRef = useRef(0);
  const [isClearing, setIsClearing] = useState(false);
  const openerRef = useRef<(() => void) | null>(null);
  const openCart = useCallback(() => openerRef.current?.(), []);
  const setOpener = useCallback((open: (() => void) | null) => {
    openerRef.current = open;
  }, []);

  const apply = useCallback((action: CartAction) => {
    const previous = stateRef.current;
    stateRef.current = cartReducer(previous, action);
    // The reducer ignores a late seed; the server-cart reference must ignore it too.
    if (
      action.type === "replaced" ||
      (action.type === "hydrated" && stateRef.current !== previous)
    ) {
      serverCartRef.current = action.cart;
    }
    dispatch(action);
  }, []);

  const { clear, ensureReady, lineQueue, loadFirst, refreshCart, seed } = useCartServerSync({
    apply,
    serverCartRef,
    stateRef,
  });

  const mutationsRef = useRef<CartMutations | null>(null);
  // Created on the first mutation, like the line queue: every dependency reads refs or stable callbacks.
  const mutations = useCallback(() => {
    mutationsRef.current ??= createCartMutations({
      apply,
      clear,
      ensureReady,
      lineQueue,
      nextSequence: () => (sequenceRef.current += 1),
      onClearing: setIsClearing,
      readableError: readableApiError,
      readState: () => stateRef.current,
    });

    return mutationsRef.current;
  }, [apply, clear, ensureReady, lineQueue]);

  const addItem = useCallback(
    (input: CartAddItemInput) => {
      openCart();

      return mutations().addItem(input);
    },
    [mutations, openCart],
  );

  const updateQuantity = useCallback(
    (variantId: CartVariantId, nextQuantity: number) =>
      mutations().updateQuantity(variantId, nextQuantity),
    [mutations],
  );

  const removeItem = useCallback(
    (itemId: CartItemId, variantId?: CartVariantId) =>
      mutations().removeItem(itemId, variantId),
    [mutations],
  );

  const clearCart = useCallback(() => mutations().clearCart(), [mutations]);

  const flushPendingUpdates = useCallback(() => mutations().settled(), [mutations]);

  const cart = useMemo(() => visibleCart(state), [state]);
  const itemCount = useMemo(() => cartItemCount(state), [state]);
  // The reducer's pending requests are the one source; "all" marks a running `clearCart`.
  const pendingItemIds = useMemo(
    () =>
      new Set<CartVariantId | CartItemId | "all">([
        ...cartPendingVariantIds(state),
        ...(isClearing ? ["all" as const] : []),
      ]),
    [isClearing, state],
  );

  const value = useMemo<CartContextValue>(
    () => ({
      addItem,
      cart,
      clearCart,
      error: state.error,
      flushPendingUpdates,
      isEmpty: !cart || cart.items.length === 0,
      isLoading: state.status === "idle",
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
      clearCart,
      flushPendingUpdates,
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

  const input = useMemo(() => ({ seed, setOpener }), [seed, setOpener]);

  return (
    <CartInputContext.Provider value={input}>
      <CartContext.Provider value={value}>
        <Suspense fallback={null}>
          <FirstLoad load={loadFirst} />
        </Suspense>
        {children}
      </CartContext.Provider>
    </CartInputContext.Provider>
  );
}

export function useCart(): CartContextValue {
  const context = useContext(CartContext);

  if (!context) {
    throw new Error("useCart must be used within a CartProvider");
  }

  return context;
}

function useCartInput() {
  const input = useContext(CartInputContext);

  if (!input) {
    throw new Error("The cart input must be used within a CartProvider");
  }

  return input;
}

/** For `useCartSeed` only: hands the server-loaded cart to the provider. */
export function useCartSeeder(): (cart: CartData | null) => void {
  return useCartInput().seed;
}

/**
 * For the part of the look that shows the cart beside the page: `open` runs when a product was added or somebody asks for
 * the cart. `open` must be stable. Without such a part nothing opens.
 */
export function useCartOpener(open: () => void): void {
  const { setOpener } = useCartInput();

  // Before the paint, so no press can come earlier.
  useLayoutEffect(() => {
    setOpener(open);

    return () => setOpener(null);
  }, [open, setOpener]);
}
