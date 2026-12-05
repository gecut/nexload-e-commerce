"use client";

import { useEffect, useRef } from "react";

import { logBrowserError } from "@/shared/lib/logging.browser";

export type RouteErrorProps = {
  error: Error & { digest?: string };
  retry(): void;
  title?: string;
};

/** Route-level error state; logs once per mounted error and retries the failed segment. */
export function RouteError({ error, retry, title = "مشکلی پیش آمد" }: RouteErrorProps) {
  const loggedError = useRef<Error | null>(null);

  useEffect(() => {
    if (loggedError.current === error) return;
    loggedError.current = error;
    logBrowserError(
      { component: "route-error", digest: error.digest, event: "web.route.failed" },
      error,
      "Route rendering failed",
    );
  }, [error]);

  return (
    <div className="site-container grid min-h-[60svh] place-items-center pb-section pt-28 md:pt-32">
      <section className="max-w-xl rounded-surface border border-border bg-background p-8 text-center shadow-raised">
        <h1 className="type-page-title">{title}</h1>
        <p className="mt-4 type-body text-muted">صفحه بارگذاری نشد. دوباره تلاش کنید.</p>
        <button
          className="mt-7 min-h-12 rounded-control bg-accent px-5 font-semibold text-accent-foreground"
          onClick={retry}
          type="button"
        >
          تلاش دوباره
        </button>
      </section>
    </div>
  );
}
