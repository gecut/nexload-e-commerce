"use client";

import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import { api, readableApiError } from "@/shared/lib/api.client";
import { useOverlay } from "@/shared/ui/overlay";

type CartData = Awaited<ReturnType<typeof api.cart.get>>;
export type CartItemData = CartData["items"][number];
export type CartItemId = CartItemData["id"];
export type VariantId = CartItemData["variant"]["id"];

export type AddItemInput = {
  product?: CartItemData["product"];
  productTitle?: string;
  quantity: number;
  unitPrice?: number;
  variantId: VariantId;
  variantTitle?: string;
};

type CartContextValue = {
  addItem: (input: AddItemInput) => Promise<void>;
  cart: CartData | null;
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
  updateQuantity: (
    variantId: VariantId,
    nextQuantity: number,
    itemId?: CartItemId,
  ) => Promise<void>;
};

const CartContext = createContext<CartContextValue | null>(null);

export type CartProviderProps = {
  children: ReactNode;
};

export function CartProvider({ children }: CartProviderProps) {
  const [serverCart, setServerCart] = useState<CartData | null>(null);
  const [optimisticCart, setOptimisticCart] = useState<CartData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [pendingItemIds, setPendingItemIds] = useState<Set<VariantId | CartItemId | "all">>(new Set());
  const [error, setError] = useState<string | null>(null);

  const debounceTimersRef = useRef<Map<VariantId, ReturnType<typeof setTimeout>>>(new Map());
  const pendingQuantitiesRef = useRef<Map<VariantId, { itemId?: CartItemId; quantity: number }>>(new Map());
  const requestSeqRef = useRef<Map<VariantId, number>>(new Map());

  // Cleanup pending debounce timers on unmount
  useEffect(() => {
    const timers = debounceTimersRef.current;
    const pending = pendingQuantitiesRef.current;

    return () => {
      timers.forEach((timer) => clearTimeout(timer));
      timers.clear();
      pending.clear();
    };
  }, []);

  const { openOverlay, closeOverlay, isOpen: isOverlayOpen } = useOverlay();
  const isOpen = isOverlayOpen("cart-drawer");

  const openCart = useCallback(() => {
    openOverlay("cart-drawer");
  }, [openOverlay]);

  const closeCart = useCallback((options?: { isNavigating?: boolean }) => {
    closeOverlay(options);
  }, [closeOverlay]);

  // Initial cart load
  const refreshCart = useCallback(async () => {
    try {
      const data = await api.cart.get({});
      setServerCart(data);
      setOptimisticCart(data);
      setError(null);
    } catch (err) {
      setError(readableApiError(err));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    void api.cart
      .get({})
      .then((data) => {
        if (!active) return;
        setServerCart(data);
        setOptimisticCart(data);
        setError(null);
      })
      .catch((err) => {
        if (!active) return;
        setError(readableApiError(err));
      })
      .finally(() => {
        if (!active) return;
        setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  // Active cart is optimistic if present, otherwise server cart
  const cart = optimisticCart ?? serverCart;

  const itemCount = useMemo(() => {
    if (!cart?.items) return 0;

    return cart.items.reduce((total, item) => total + item.quantity, 0);
  }, [cart]);

  const isEmpty = useMemo(() => !cart?.items || cart.items.length === 0, [cart]);

  const setItemPending = useCallback((id: VariantId | CartItemId | "all", isPending: boolean) => {
    setPendingItemIds((prev) => {
      const next = new Set(prev);

      if (isPending) next.add(id);
      else next.delete(id);

      return next;
    });
  }, []);

  // Optimistic Add Item
  const addItem = useCallback(
    async (input: AddItemInput) => {
      const { variantId, quantity, product, productTitle, variantTitle, unitPrice } = input;
      setError(null);
      setItemPending(variantId, true);

      // Optimistic update
      setOptimisticCart((current) => {
        const base = current ?? { id: "temp", items: [], subtotal: 0 };
        const existingIndex = base.items.findIndex(
          (item) => item.variant.id === variantId,
        );

        let newItems: CartItemData[];

        if (existingIndex >= 0) {
          const existing = base.items[existingIndex];

          if (!existing) return base;
          const updated: CartItemData = {
            ...existing,
            lineTotal: existing.unitPrice * (existing.quantity + quantity),
            quantity: existing.quantity + quantity,
          };
          newItems = [...base.items];
          newItems[existingIndex] = updated;
        } else {
          const newItem: CartItemData = {
            appliedTier: null,
            baseUnitPrice: unitPrice ?? 0,
            id: `temp-${variantId}`,
            lineTotal: (unitPrice ?? 0) * quantity,
            nextTier: null,
            pricingSource: "base",
            product: product ?? {
              id: 0,
              image: null,
              slug: "",
              title: productTitle ?? "محصول انتخابی",
            },
            quantity,
            savingsAmount: 0,
            unitPrice: unitPrice ?? 0,
            variant: {
              id: variantId,
              sku: "",
              title: variantTitle ?? "",
            },
          };
          newItems = [newItem, ...base.items];
        }

        const newSubtotal = newItems.reduce(
          (acc, item) => acc + item.lineTotal,
          0,
        );

        return {
          ...base,
          items: newItems,
          subtotal: newSubtotal,
        };
      });

      // Automatically open cart drawer for fast visual confirmation
      openCart();

      try {
        const currentItem = (serverCart?.items ?? []).find(
          (item) => item.variant.id === variantId,
        );
        const finalQuantity = (currentItem?.quantity ?? 0) + quantity;
        const result = await api.cart.setItem({
          quantity: finalQuantity,
          variantId,
        });
        setServerCart(result);
        setOptimisticCart(result);
      } catch (err) {
        // Rollback to server state
        setOptimisticCart(serverCart);
        setError(readableApiError(err));
      } finally {
        setItemPending(variantId, false);
      }
    },
    [openCart, serverCart, setItemPending],
  );

  // Flush any pending debounced updates (e.g. before navigating to checkout)
  const flushPendingUpdates = useCallback(async () => {
    const entries = Array.from(pendingQuantitiesRef.current.entries());

    if (entries.length === 0) return;

    debounceTimersRef.current.forEach((timer) => clearTimeout(timer));
    debounceTimersRef.current.clear();
    pendingQuantitiesRef.current.clear();

    try {
      let latestCart: CartData = serverCart ?? { id: "", items: [], subtotal: 0 };

      for (const [variantId, { quantity }] of entries) {
        latestCart = await api.cart.setItem({
          quantity,
          variantId,
        });
      }
      setServerCart(latestCart);
      setOptimisticCart(latestCart);
    } catch (err) {
      setOptimisticCart(serverCart);
      setError(readableApiError(err));
    }
  }, [serverCart]);

  // Optimistic Remove Item
  const removeItem = useCallback(
    async (itemId: CartItemId, variantId?: VariantId) => {
      setError(null);
      setItemPending(itemId, true);

      // Cancel any debounced updates for this variant or item
      if (variantId !== undefined) {
        const timer = debounceTimersRef.current.get(variantId);

        if (timer) {
          clearTimeout(timer);
          debounceTimersRef.current.delete(variantId);
        }
        pendingQuantitiesRef.current.delete(variantId);
      }

      // Optimistic update
      setOptimisticCart((current) => {
        if (!current) return current;
        const newItems = current.items.filter((item) =>
          variantId !== undefined
            ? item.variant.id !== variantId
            : item.id !== itemId,
        );
        const newSubtotal = newItems.reduce(
          (acc, item) => acc + item.lineTotal,
          0,
        );

        return { ...current, items: newItems, subtotal: newSubtotal };
      });

      try {
        const result = await api.cart.removeItem({ itemId });
        setServerCart(result);
        setOptimisticCart(result);
      } catch (err) {
        setOptimisticCart(serverCart);
        setError(readableApiError(err));
      } finally {
        setItemPending(itemId, false);
      }
    },
    [serverCart, setItemPending],
  );

  // Optimistic & Debounced Update Quantity
  const updateQuantity = useCallback(
    async (
      variantId: VariantId,
      nextQuantity: number,
      itemId?: CartItemId,
    ) => {
      setError(null);

      // If quantity drops to 0 or below, execute immediate removal
      if (nextQuantity <= 0) {
        const existingTimer = debounceTimersRef.current.get(variantId);

        if (existingTimer) {
          clearTimeout(existingTimer);
          debounceTimersRef.current.delete(variantId);
        }
        pendingQuantitiesRef.current.delete(variantId);

        const resolvedItemId =
          itemId ??
          (optimisticCart ?? serverCart)?.items.find(
            (item) => item.variant.id === variantId,
          )?.id;

        if (resolvedItemId !== undefined) {
          await removeItem(resolvedItemId, variantId);
        }

        return;
      }

      // Step 1: Immediate optimistic update in state (0ms latency, zero flicker/lock)
      setOptimisticCart((current) => {
        if (!current) return current;

        const newItems = current.items.map((item) => {
          if (item.variant.id !== variantId) return item;

          return {
            ...item,
            lineTotal: item.unitPrice * nextQuantity,
            quantity: nextQuantity,
          };
        });
        const newSubtotal = newItems.reduce(
          (acc, item) => acc + item.lineTotal,
          0,
        );

        return { ...current, items: newItems, subtotal: newSubtotal };
      });

      // Step 2: Record pending target quantity
      pendingQuantitiesRef.current.set(variantId, { itemId, quantity: nextQuantity });

      // Step 3: Clear any existing timer for this variant
      const existingTimer = debounceTimersRef.current.get(variantId);

      if (existingTimer) {
        clearTimeout(existingTimer);
      }

      // Step 4: Schedule debounced sync to backend (350ms)
      const syncQuantity = async (): Promise<void> => {
        debounceTimersRef.current.delete(variantId);
        const pending = pendingQuantitiesRef.current.get(variantId);

        if (!pending) return;
        pendingQuantitiesRef.current.delete(variantId);

        const seq = (requestSeqRef.current.get(variantId) ?? 0) + 1;
        requestSeqRef.current.set(variantId, seq);

        try {
          const result = await api.cart.setItem({
            quantity: pending.quantity,
            variantId,
          });

          // Discard response if a newer request for this variant was initiated
          if (requestSeqRef.current.get(variantId) !== seq) {
            return;
          }

          setServerCart(result);

          // Update optimisticCart with authoritative server calculation,
          // preserving any other active in-flight optimistic modifications
          setOptimisticCart((current) => {
            if (!current) return result;
            if (pendingQuantitiesRef.current.size > 0) {
              const mergedItems = result.items.map((srvItem) => {
                const otherPending = pendingQuantitiesRef.current.get(srvItem.variant.id);

                if (otherPending !== undefined) {
                  return {
                    ...srvItem,
                    lineTotal: srvItem.unitPrice * otherPending.quantity,
                    quantity: otherPending.quantity,
                  };
                }

                return srvItem;
              });
              const mergedSubtotal = mergedItems.reduce(
                (acc, it) => acc + it.lineTotal,
                0,
              );

              return { ...result, items: mergedItems, subtotal: mergedSubtotal };
            }

            return result;
          });
        } catch (err) {
          if (requestSeqRef.current.get(variantId) === seq) {
            setOptimisticCart(serverCart);
            setError(readableApiError(err));
          }
        }
      };
      // syncQuantity handles its own failures, so the timer does not await it.
      const timer = setTimeout(() => {
        void syncQuantity();
      }, 350);

      debounceTimersRef.current.set(variantId, timer);
    },
    [optimisticCart, removeItem, serverCart],
  );

  // Optimistic Clear Cart
  const clearCart = useCallback(async () => {
    setError(null);
    setItemPending("all", true);

    // Cancel all pending debounces
    debounceTimersRef.current.forEach((timer) => clearTimeout(timer));
    debounceTimersRef.current.clear();
    pendingQuantitiesRef.current.clear();

    setOptimisticCart((current) =>
      current ? { ...current, items: [], subtotal: 0 } : null,
    );

    try {
      const result = await api.cart.clear({});
      setServerCart(result);
      setOptimisticCart(result);
    } catch (err) {
      setOptimisticCart(serverCart);
      setError(readableApiError(err));
    } finally {
      setItemPending("all", false);
    }
  }, [serverCart, setItemPending]);

  const value = useMemo<CartContextValue>(
    () => ({
      addItem,
      cart,
      clearCart,
      closeCart,
      error,
      flushPendingUpdates,
      isEmpty,
      isLoading,
      isOpen,
      itemCount,
      openCart,
      pendingItemIds,
      refreshCart,
      removeItem,
      updateQuantity,
    }),
    [
      addItem,
      cart,
      clearCart,
      closeCart,
      error,
      flushPendingUpdates,
      isEmpty,
      isLoading,
      isOpen,
      itemCount,
      openCart,
      pendingItemIds,
      refreshCart,
      removeItem,
      updateQuantity,
    ],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const context = useContext(CartContext);

  if (!context) {
    throw new Error("useCart must be used within a CartProvider");
  }

  return context;
}
