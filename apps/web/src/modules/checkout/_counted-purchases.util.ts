import * as z from "zod";

type MarkerStorage = Pick<Storage, "getItem" | "setItem">;

const storageKey = "shop:counted-purchases";
const maxEntries = 50;
const markerSchema = z.array(z.number());

function browserStorage(): MarkerStorage | null {
  // Private mode can throw on the property access itself.
  try {
    return (globalThis as { localStorage?: Storage }).localStorage ?? null;
  } catch {
    return null;
  }
}

function readMarker(storage: MarkerStorage | null): number[] {
  try {
    const parsed = markerSchema.safeParse(JSON.parse(storage?.getItem(storageKey) ?? "[]"));

    return parsed.success ? parsed.data : [];
  } catch {
    return [];
  }
}

export function isPurchaseCounted(orderId: number, storage = browserStorage()): boolean {
  return readMarker(storage).includes(orderId);
}

/**
 * Marks the order as counted: its id alone, with no amount, date or customer. True only when it was not marked before
 * and the mark is kept; without a mark every reload would count the order again.
 */
export function countPurchase(orderId: number, storage = browserStorage()): boolean {
  const counted = readMarker(storage);

  if (storage === null || counted.includes(orderId)) return false;
  try {
    storage.setItem(storageKey, JSON.stringify([orderId, ...counted].slice(0, maxEntries)));

    return true;
  } catch {
    return false;
  }
}
