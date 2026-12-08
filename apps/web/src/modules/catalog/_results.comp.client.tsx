"use client";

import type { ReactNode } from "react";

import { useCatalogStatus } from "./_context.hook.client";

/**
 * While a filter, sort or quantity change loads, one thin line sweeps above the grid and the old
 * results dim. One signal is enough: the visitor caused the change and is looking at the grid.
 */
export function CatalogResults({ children }: { children: ReactNode }) {
  const { pending, error } = useCatalogStatus();

  return (
    <div className="relative min-h-96">
      <p aria-live="polite" className="sr-only">
        {pending ? "در حال به‌روزرسانی محصولات…" : ""}
      </p>

      <div
        aria-hidden="true"
        className={`bg-accent/15 duration-base ease-standard absolute inset-x-0 top-0 h-0.5 overflow-hidden transition-opacity ${
          pending ? "opacity-100" : "opacity-0"
        }`}
      >
        <div className="catalog-progress-sweep bg-accent h-full w-1/3" />
      </div>

      {error ? (
        <p className="text-danger type-body mt-4" role="alert">
          {error}
        </p>
      ) : null}

      <div
        aria-busy={pending}
        className={`duration-base ease-standard transition-opacity ${pending ? "pointer-events-none opacity-50" : ""}`}
      >
        {children}
      </div>
    </div>
  );
}
