"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

/**
 * Reads the numbers of the page again when the person comes back to this browser tab, without a reload: what stands
 * in the search box stays.
 */
export function RefreshOnReturn(): null {
  const router = useRouter();

  useEffect(() => {
    const refresh = () => {
      if (document.visibilityState === "visible") router.refresh();
    };

    document.addEventListener("visibilitychange", refresh);

    return () => {
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [router]);

  return null;
}
