import type { CartData, CartVariantId } from "./_state.service";

export type CartLineResult = { cart: CartData; sequence: number };

type Waiter = {
  reject: (error: unknown) => void;
  resolve: (result: CartLineResult) => void;
};

type WaitingRequest = { quantity: number; sequence: number; waiters: Waiter[] };

export type CartLineQueue = {
  /** Resolves once every queued request has settled; it never rejects. */
  drain(): Promise<void>;
  enqueue(
    variantId: CartVariantId,
    quantity: number,
    sequence: number,
  ): Promise<CartLineResult>;
};

/**
 * Serializes absolute-quantity cart calls: one call runs at a time across all variants, variants with a
 * waiting request are served in arrival order, and a newer request for a variant replaces its waiting one,
 * so only the last quantity is sent. A replaced request settles with the result of the request that replaced it.
 */
export function createCartLineQueue(
  send: (variantId: CartVariantId, quantity: number) => Promise<CartData>,
): CartLineQueue {
  const waiting = new Map<CartVariantId, WaitingRequest>();
  let running: Promise<void> | null = null;

  async function run(): Promise<void> {
    for (
      let next = waiting.entries().next();
      !next.done;
      next = waiting.entries().next()
    ) {
      const [variantId, request] = next.value;
      waiting.delete(variantId);

      try {
        const cart = await send(variantId, request.quantity);

        for (const waiter of request.waiters)
          waiter.resolve({ cart, sequence: request.sequence });
      } catch (error) {
        for (const waiter of request.waiters) waiter.reject(error);
      }
    }
    // Cleared in the same step that saw an empty queue, so a later enqueue always starts a new run.
    running = null;
  }

  function start(): void {
    if (running) return;
    running = run();
  }

  return {
    async drain() {
      while (running) await running;
    },
    enqueue(variantId, quantity, sequence) {
      return new Promise<CartLineResult>((resolve, reject) => {
        const previous = waiting.get(variantId);
        // Map keeps insertion order; deleting first would move the variant to the back, so update in place.
        waiting.set(variantId, {
          quantity,
          sequence,
          waiters: [...(previous?.waiters ?? []), { reject, resolve }],
        });
        start();
      });
    },
  };
}
