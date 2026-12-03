"use client";

import type { ReactNode } from "react";

import { Spinner } from "@heroui/react";

import { useCatalogStatus } from "./_catalog-context";

export function CatalogResults({ children }: { children: ReactNode }) {
  const { pending, error } = useCatalogStatus();

  return (
    <div className="relative min-h-[24rem]">
      <p aria-live="polite" className="sr-only">
        {pending ? "در حال به‌روزرسانی محصولات…" : ""}
      </p>

      {/* Smooth Indeterminate Progress Bar */}
      <div
        aria-hidden="true"
        className={`absolute -top-3 inset-x-0 z-10 h-1 overflow-hidden rounded-full bg-accent/15 transition-opacity duration-300 ${
          pending ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
      >
        <div className="catalog-progress-sweep h-full w-1/3 rounded-full bg-gradient-to-r from-accent/50 via-accent to-accent/50 shadow-[0_0_8px_var(--accent)]" />
      </div>

      {error ? (
        <p className="mb-3 text-sm text-danger" role="alert">
          {error}
        </p>
      ) : null}

      {/* Grid Content with gentle fade and blur */}
      <div
        aria-busy={pending}
        className={`transition-all duration-200 ${
          pending
            ? "pointer-events-none opacity-40 blur-[0.4px]"
            : "opacity-100"
        }`}
      >
        {children}
      </div>

      {/* Floating Centered Glass Loading Badge */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 z-20 flex items-start justify-center pt-28 transition-opacity duration-200 ${
          pending ? "opacity-100" : "opacity-0"
        }`}
      >
        <div className="border-border/70 bg-surface/85 text-foreground flex items-center gap-2.5 rounded-2xl border px-4 py-2.5 shadow-xl backdrop-blur-md">
          <Spinner
            aria-label="در حال بارگذاری محصولات"
            className="text-accent size-4"
            size="sm"
          />
          <span className="text-xs font-bold">در حال به‌روزرسانی…</span>
        </div>
      </div>
    </div>
  );
}
