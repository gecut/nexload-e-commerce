"use client";

import { useCatalogStatus } from "./_catalog-context";

import type { ReactNode } from "react";

export function CatalogResults({ children }: { children: ReactNode }) {
  const { pending, error } = useCatalogStatus();
  return <>
    <p aria-live="polite" className="text-muted text-sm">{pending ? "در حال به‌روزرسانی محصولات…" : ""}</p>
    {error ? <p className="text-danger text-sm" role="alert">{error}</p> : null}
    <div aria-busy={pending} className={pending ? "opacity-60" : undefined}>{children}</div>
  </>;
}
