import { ORPCError } from "@orpc/client";

import { singleFlight } from "@/shared/lib";

import type { PurchaseVariant } from "./_purchase-state.util";

import { stockAlertRefusal, type StockAlertRefusal, type StockAlerts } from "./_stock-alert.util";

type VariantId = PurchaseVariant["id"];
type VariantIds = { variantIds: readonly VariantId[] };

export type StockAlertClient = {
  create: (input: { variantId: VariantId }) => Promise<VariantIds>;
  /** Fails for a guest; it comes before the list, so a guest makes no list request. */
  currentUser: () => Promise<unknown>;
  list: () => Promise<VariantIds>;
  remove: (input: { variantId: VariantId }) => Promise<VariantIds>;
};

export type StockAlertResult = "saved" | "signed-out" | StockAlertRefusal;

const isSignedOut = (error: unknown) => error instanceof ORPCError && error.code === "UNAUTHORIZED";

/** The back-in-stock requests of one visitor, for the whole page. */
export function createStockAlertStore(client: StockAlertClient) {
  let alerts: StockAlerts = { kind: "loading" };
  /** Counts everything that makes a list on its way older than the page: a change, a sign-in, a sign-out. */
  let revision = 0;
  const listeners = new Set<() => void>();

  function show(next: StockAlerts) {
    alerts = next;
    for (const listener of listeners) listener();
  }

  async function readAlerts(): Promise<StockAlerts> {
    try {
      await client.currentUser();
      const { variantIds } = await client.list();

      return { kind: "ready", variantIds: new Set(variantIds) };
    } catch (error) {
      // The API client logged the failure; the page shows it as unknown, with a retry.
      return { kind: isSignedOut(error) ? "guest" : "failed" };
    }
  }

  const load = singleFlight(async () => {
    let before: number;
    let next: StockAlerts;

    do {
      before = revision;
      next = await readAlerts();
    } while (before !== revision);
    show(next);
  });

  async function change(call: () => Promise<VariantIds>): Promise<StockAlertResult> {
    // No request for a known guest: a 401 would tell the whole page that a session ended.
    if (alerts.kind === "guest") return "signed-out";
    revision += 1;
    try {
      const { variantIds } = await call();

      revision += 1;
      show({ kind: "ready", variantIds: new Set(variantIds) });

      return "saved";
    } catch (error) {
      if (isSignedOut(error)) {
        signOut();

        return "signed-out";
      }
      const refusal = stockAlertRefusal(error);

      revision += 1;
      if (refusal === "not-offered") show({ kind: "not-offered" });
      // The answer may be lost after the shop saved it, so the list decides what is true.
      else void load();
      if (refusal === null) throw error;

      return refusal;
    }
  }

  function signOut() {
    revision += 1;
    show({ kind: "guest" });
  }

  return {
    cancel: (variantId: VariantId) => change(() => client.remove({ variantId })),
    /** Loads the list for the first alert on the page; later ones share it. */
    ensureLoaded: () => {
      if (alerts.kind === "loading") void load();
    },
    reload: () => {
      show({ kind: "loading" });

      return load();
    },
    request: (variantId: VariantId) => change(() => client.create({ variantId })),
    signedIn: () => {
      revision += 1;
      show({ kind: "loading" });
      // Nobody looks at an alert yet: the first one that appears loads the list.
      if (listeners.size > 0) void load();
    },
    signedOut: signOut,
    snapshot: () => alerts,
    subscribe: (listener: () => void) => {
      listeners.add(listener);

      return () => {
        listeners.delete(listener);
      };
    },
  };
}
