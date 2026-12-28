import { ORPCError } from "@orpc/client";

import type { CartLineQueue } from "./_sync.service";

import {
  type CartAction,
  type CartData,
  type CartItemId,
  cartQuantityOf,
  type CartState,
  type CartVariantId,
} from "./_state.service";

/** What a cart mutation answers once the cart is confirmed or rolled back. */
export type CartOutcome = { message: string; ok: false } | { ok: true };

export type CartAddItemInput = {
  product?: CartData["items"][number]["product"];
  productTitle?: string;
  /** The number of units to add to the current quantity. */
  quantity: number;
  variantId: CartVariantId;
  variantTitle?: string;
};

export type CartMutationDeps = {
  apply: (action: CartAction) => void;
  clear: () => Promise<CartData>;
  /** Loads the cart when it is not ready yet; `false` when that load failed. */
  ensureReady: () => Promise<boolean>;
  lineQueue: () => CartLineQueue;
  nextSequence: () => number;
  onClearing: (isClearing: boolean) => void;
  readableError: (error: unknown) => string;
  readState: () => CartState;
};

const NOT_AVAILABLE = "این تعداد از این مدل موجود نیست.";

/** The API answers a line that cannot be sold in this quantity with the general text of a conflict; here the reason is known. */
function isStockRefusal(error: unknown): boolean {
  return error instanceof ORPCError && error.defined && error.code === "CONFLICT";
}

/** The provider's cart mutations: each one applies its actions and answers a `CartOutcome`, never a rejection. */
export function createCartMutations(deps: CartMutationDeps) {
  const ok: CartOutcome = { ok: true };

  function notReady(): CartOutcome {
    return {
      message: deps.readState().error ?? deps.readableError(null),
      ok: false,
    };
  }

  async function setLine(
    variantId: CartVariantId,
    quantity: number,
  ): Promise<CartOutcome> {
    const sequence = deps.nextSequence();
    const target = Math.max(0, quantity);
    deps.apply({
      quantity: target,
      sequence,
      type: "quantity-requested",
      variantId,
    });

    try {
      const result = await deps
        .lineQueue()
        .enqueue(variantId, target, sequence);
      deps.apply({
        cart: result.cart,
        sequence: result.sequence,
        type: "server-confirmed",
        variantId,
      });

      return ok;
    } catch (error) {
      const message = isStockRefusal(error) ? NOT_AVAILABLE : deps.readableError(error);
      deps.apply({ message, sequence, type: "request-failed", variantId });

      return { message, ok: false };
    }
  }

  return {
    async addItem(input: CartAddItemInput): Promise<CartOutcome> {
      if (!(await deps.ensureReady())) return notReady();

      return setLine(
        input.variantId,
        cartQuantityOf(deps.readState(), input.variantId) + input.quantity,
      );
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
    async removeItem(
      itemId: CartItemId,
      variantId?: CartVariantId,
    ): Promise<CartOutcome> {
      const resolvedVariantId =
        variantId ??
        deps.readState().cart?.items.find((item) => item.id === itemId)?.variant
          .id;

      // The line is gone already, so there is nothing to remove.
      if (resolvedVariantId === undefined) return ok;

      return setLine(resolvedVariantId, 0);
    },
    async updateQuantity(
      variantId: CartVariantId,
      nextQuantity: number,
    ): Promise<CartOutcome> {
      if (!(await deps.ensureReady())) return notReady();

      return setLine(variantId, nextQuantity);
    },
  };
}

export type CartMutations = ReturnType<typeof createCartMutations>;
