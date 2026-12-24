"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

import { onReturn } from "./_on-return.util";

/**
 * Reads the numbers of the page again when the person comes back to this browser tab, without a reload: what stands
 * in the search box stays.
 */
export function RefreshOnReturn(): null {
  const router = useRouter();

  useEffect(() => onReturn(document, () => {
    router.refresh();
  }), [router]);

  return null;
}
