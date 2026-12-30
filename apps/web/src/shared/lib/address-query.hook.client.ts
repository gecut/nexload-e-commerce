"use client";

import { useSyncExternalStore } from "react";

const subscribe = () => () => {};

/**
 * One parameter of the address, `null` on the server and for the first moment in the browser. For a page that is stored
 * for everybody: `useSearchParams()` would leave everything around it out of the stored HTML, so a form that only needs
 * to know where to go afterwards would start as grey boxes. Not for text that the visitor should see at once.
 */
export function useAddressParam(name: string): string | null {
  return useSyncExternalStore(subscribe, () => new URLSearchParams(window.location.search).get(name), () => null);
}
