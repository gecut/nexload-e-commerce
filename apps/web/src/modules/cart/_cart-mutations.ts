import type { LineQueue } from "./_cart-sync";

import {
  type CartAction,
  type CartData,
  type CartItemId,
  type CartState,
  quantityOf,
  type VariantId,
} from "./_cart-state";

/** What a cart mutation answers once the cart is confirmed or rolled back. */
export type CartOutcome = { message: string; ok: false } | { ok: true };

export type AddItemInput = {
  product?: CartData["items"][number]["product"];
  productTitle?: string;
  /** The number of units to add to the current quantity. */
  quantity: number;
  unitPrice?: number;
  variantId: VariantId;
  variantTitle?: string;
};

export type CartMutationDeps = {
  apply: (action: CartAction) => void;
  clear: () => Promise<CartData>;
  /** Loads the cart when it is not ready yet; `false` when that load failed. */
  ensureReady: () => Promise<boolean>;
  lineQueue: () => LineQueue;
  nextSequence: () => number;
  onClearing: (isClearing: boolean) => void;
  readableError: (error: unknown) => string;
  readState: () => CartState;
};

/** The provider's cart mutations: each one applies its actions and answers a `CartOutcome`, never a rejection. */
export function createCartMutations(deps: CartMutationDeps) {
  const ok: CartOutcome = { ok: true };

  function notReady(): CartOutcome {
    return { message: deps.readState().error ?? deps.readableError(null), ok: false };
  }

  async function setLine(variantId: VariantId, quantity: number): Promise<CartOutcome> {
    const sequence = deps.nextSequence();
    const target = Math.max(0, quantity);
    deps.apply({ quantity: target, sequence, type: "quantity-requested", variantId });

    try {
      const result = await deps.lineQueue().enqueue(variantId, target, sequence);
      deps.apply({ cart: result.cart, sequence: result.sequence, type: "server-confirmed", variantId });

      return ok;
    } catch (error) {
      const message = deps.readableError(error);
      deps.apply({ message, sequence, type: "request-failed", variantId });

      return { message, ok: false };
    }
  }

  return {
    async addItem(input: AddItemInput): Promise<CartOutcome> {
      if (!(await deps.ensureReady())) return notReady();

      return setLine(input.variantId, quantityOf(deps.readState(), input.variantId) + input.quantity);
    },
    async clearCart(): Promise<CartOutcome> {
      deps.onClearing(true);

      try {
        await deps.lineQueue().drain();
        deps.apply({ cart: await deps.clear(), type: "replaced" });

        return ok;
      } catch (error) {
        const message = deps.readableError(error);
        // `load-failed` keeps a known cart and only records the error.
        deps.apply({ message, type: "load-failed" });

        return { message, ok: false };
      } finally {
        deps.onClearing(false);
      }
    },
    async removeItem(itemId: CartItemId, variantId?: VariantId): Promise<CartOutcome> {
      const resolvedVariantId =
        variantId ?? deps.readState().cart?.items.find((item) => item.id === itemId)?.variant.id;

      // The line is gone already, so there is nothing to remove.
      if (resolvedVariantId === undefined) return ok;

      return setLine(resolvedVariantId, 0);
    },
    async updateQuantity(variantId: VariantId, nextQuantity: number): Promise<CartOutcome> {
      if (!(await deps.ensureReady())) return notReady();

      return setLine(variantId, nextQuantity);
    },
  };
}

export type CartMutations = ReturnType<typeof createCartMutations>;
