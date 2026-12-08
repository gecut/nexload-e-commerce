"use client";

import { useEffect, useRef } from "react";

import { logBrowserError } from "@/shared/lib/client";

export type RouteErrorProps = {
  error: Error & { digest?: string };
  retry(): void;
  title?: string;
};

/** Route-level error state; logs once per mounted error and retries the failed segment. */
export function RouteError({
  error,
  retry,
  title = "مشکلی پیش آمد",
}: RouteErrorProps) {
  const loggedError = useRef<Error | null>(null);

  useEffect(() => {
    if (loggedError.current === error) return;
    loggedError.current = error;
    logBrowserError(
      {
        component: "route-error",
        digest: error.digest,
        event: "web.route.failed",
      },
      error,
      "Route rendering failed",
    );
  }, [error]);

  return (
    <div className="site-container page-state-min-height pb-section pt-header-clear grid place-items-center">
      <section className="rounded-surface bg-surface-secondary p-block max-w-xl text-center">
        <h1 className="type-page-title">{title}</h1>
        <p className="type-body text-muted mt-4">
          صفحه بارگذاری نشد. دوباره تلاش کنید.
        </p>
        <button
          className="rounded-soft bg-accent text-accent-foreground mt-7 min-h-12 px-5 font-semibold"
          onClick={retry}
          type="button"
        >
          تلاش دوباره
        </button>
      </section>
    </div>
  );
}
