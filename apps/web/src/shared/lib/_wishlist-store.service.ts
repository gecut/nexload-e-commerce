import { ORPCError } from "@orpc/client";
import { match } from "ts-pattern";

import { singleFlight } from "./single-flight.util";

type ProductId = number | string;
type WishedProducts = { productIds: readonly ProductId[] };

/** `loading`, `guest` and `failed` show as not wished: a press then adds, which changes nothing for a product already there. */
type Wishlist =
  | { kind: "failed" }
  | { kind: "guest" }
  | { kind: "loading" }
  | { kind: "ready"; productIds: ReadonlySet<ProductId> };

export type WishlistClient = {
  add: (input: { productId: ProductId }) => Promise<WishedProducts>;
  /** Tells the other tabs. */
  changed: () => void;
  /** Fails for a guest; it comes before the list, so a guest makes no list request. */
  currentUser: () => Promise<unknown>;
  /** True when the browser knows without a request that nobody is signed in. */
  isGuest: () => boolean;
  isShown: () => boolean;
  list: () => Promise<WishedProducts>;
  remove: (input: { productId: ProductId }) => Promise<WishedProducts>;
};

export type WishlistResult = "added" | "removed" | "signed-out";

const isSignedOut = (error: unknown) => error instanceof ORPCError && error.code === "UNAUTHORIZED";

/** The wishlist of one visitor, for every heart and the list page. */
export function createWishlistStore(client: WishlistClient) {
  let wishlist: Wishlist = { kind: "loading" };
  /** Counts everything that makes a list on its way older than the page: a change, a sign-in, a sign-out. */
  let revision = 0;
  /** Another tab changed the list, or another member signed in. */
  let isOutdated = false;
  let lastChange: Promise<unknown> = Promise.resolve();
  const listeners = new Set<() => void>();

  function show(next: Wishlist) {
    wishlist = next;
    for (const listener of listeners) listener();
  }

  async function read(): Promise<Wishlist> {
    try {
      await client.currentUser();

      return { kind: "ready", productIds: new Set((await client.list()).productIds) };
    } catch (error) {
      // The API client logged the failure.
      return { kind: isSignedOut(error) ? "guest" : "failed" };
    }
  }

  const load = singleFlight(async () => {
    let before: number;
    let next: Wishlist;

    do {
      before = revision;
      next = await read();
    } while (before !== revision);
    // A list that cannot be read again leaves the hearts as they are, and the next look tries once more.
    if (next.kind === "failed" && wishlist.kind === "ready") return;
    isOutdated = false;
    show(next);
  });

  function loadIfSeen() {
    if (listeners.size > 0 && client.isShown()) void load();
  }

  function signedOut() {
    revision += 1;
    show({ kind: "guest" });
  }

  async function send(productId: ProductId, wished: boolean): Promise<WishlistResult> {
    // No request for a known guest: a 401 would tell the whole page that a session ended.
    if (client.isGuest()) return "signed-out";
    revision += 1;
    try {
      const { productIds } = await (wished ? client.add({ productId }) : client.remove({ productId }));

      revision += 1;
      show({ kind: "ready", productIds: new Set(productIds) });
      client.changed();

      return wished ? "added" : "removed";
    } catch (error) {
      if (!isSignedOut(error)) throw error;
      signedOut();

      return "signed-out";
    }
  }

  return {
    /** Puts the product on the list or takes it off. Asking twice is safe: the shop does nothing the second time. */
    change(productId: ProductId, wished: boolean): Promise<WishlistResult> {
      // One after the other: each answer is the whole list, so an older one must not come last.
      const result = lastChange.then(() => send(productId, wished));

      lastChange = result.catch(() => undefined);

      return result;
    },
    changedElsewhere: () => {
      revision += 1;
      isOutdated = true;
      loadIfSeen();
    },
    /** Loads the list for the first heart on the page; later ones share it. */
    ensureLoaded: () => {
      if (isOutdated || wishlist.kind === "loading" || wishlist.kind === "failed") void load();
    },
    isWished: (productId: ProductId) =>
      match(wishlist)
        .with({ kind: "ready" }, ({ productIds }) => productIds.has(productId))
        .with({ kind: "failed" }, { kind: "guest" }, { kind: "loading" }, () => false)
        .exhaustive(),
    pageShown: () => {
      if (isOutdated) loadIfSeen();
    },
    /** The products of a known list, or null: the same set until the list changes. */
    productIds: () => (wishlist.kind === "ready" ? wishlist.productIds : null),
    /** Reads the list again, also when it is known: another device may have changed it. */
    recheck: () => {
      revision += 1;
      isOutdated = true;
      void load();
    },
    signedIn: () => {
      revision += 1;
      isOutdated = true;
      show({ kind: "loading" });
      loadIfSeen();
    },
    signedOut,
    subscribe: (listener: () => void) => {
      listeners.add(listener);

      return () => {
        listeners.delete(listener);
      };
    },
  };
}
