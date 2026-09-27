"use client";

import { Button } from "@heroui/react";
import Link from "next/link";
import { useEffect } from "react";

import { logBrowserError } from "@/shared/lib/logging";

type ShopErrorProps = { error: Error & { digest?: string }; reset: () => void };

export function ShopError({ error, reset }: ShopErrorProps) {
  useEffect(() => {
    logBrowserError(
      {
        component: "shop-error-boundary",
        digest: error.digest,
        durationMs: 0,
        event: "web.client.error",
      },
      error,
      "Shop rendering failed",
    );
  }, [error]);

  return (
    <section className="site-container grid min-h-[65svh] content-center justify-items-center gap-4 pt-28 pb-16 text-center">
      <span className="text-danger text-sm font-bold">خطای موقت</span>
      <h1 className="text-2xl font-black">فروشگاه بارگذاری نشد</h1>
      <p className="text-muted max-w-md text-sm leading-7">
        دریافت اطلاعات با مشکل روبه‌رو شد. دوباره تلاش کنید.
      </p>
      <div className="mt-2 flex flex-wrap justify-center gap-3">
        <Button className="min-h-12" onPress={reset}>
          تلاش دوباره
        </Button>
        <Link
          className="rounded-field inline-flex min-h-12 items-center border px-5 text-sm font-bold"
          href="/shop"
        >
          بازگشت به فروشگاه
        </Link>
      </div>
    </section>
  );
}
