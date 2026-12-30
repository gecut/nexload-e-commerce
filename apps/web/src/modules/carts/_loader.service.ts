import { singleFlight } from "@/shared/lib";

import type { CartAction } from "./_state.service";
import type { CartData } from "./_state.types";

/** After this time a cart is read again when the visitor comes back to the tab: another device may have changed it. */
const MAX_AGE_MS = 60_000;

export type CartLoaderDeps = {
  apply: (action: CartAction) => void;
  /** Settles when no change of this tab is on its way. */
  drain: () => Promise<void>;
  isShown: () => boolean;
  now: () => number;
  read: () => Promise<CartData>;
  readableError: (error: unknown) => string;
};

/** Reads the cart from the API and knows when the one on the page is out of date. */
export function createCartLoader({ apply, drain, isShown, now, read, readableError }: CartLoaderDeps) {
  /** Counts everything that makes an answer on its way older than the page. */
  let revision = 0;
  let isFresh = false;
  let readAt = 0;

  /** Whether the cart could be read. A failure keeps the cart on the page, and the cart stays outdated. */
  const load = singleFlight(async (): Promise<boolean> => {
    let isSecondTry = false;

    for (;;) {
      const before = revision;

      try {
        await drain();
        const cart = await read();

        if (before !== revision) continue;
        seeded();
        apply({ cart, type: "replaced" });

        return true;
      } catch (error) {
        // The read of an ended session fails and ends the session here too; the next one asks as a guest. Only once: an
        // API that refuses every read must not be asked without end.
        if (before !== revision && !isSecondTry) {
          isSecondTry = true;
          continue;
        }
        apply({ message: readableError(error), type: "load-failed" });

        return false;
      }
    }
  });

  function seeded() {
    isFresh = true;
    readAt = now();
  }

  return {
    /** The cart is no longer what this tab knows: another tab changed it, or somebody else is signed in now. */
    changedElsewhere: () => {
      revision += 1;
      isFresh = false;
      // Nobody looks at a tab in the background: it reads once, when somebody does.
      if (isShown()) void load();
    },
    /** This tab sends a change, whose answer is newer than a read on its way. */
    changing: () => {
      revision += 1;
    },
    isFresh: () => isFresh,
    load,
    pageShown: (isRestored: boolean) => {
      if (isFresh && !isRestored && now() - readAt < MAX_AGE_MS) return;
      revision += 1;
      isFresh = false;
      void load();
    },
    /** The cart of the page came from the server. */
    seeded,
  };
}
