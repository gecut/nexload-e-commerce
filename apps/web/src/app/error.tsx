"use client";

import Link from "next/link";
import { useEffect } from "react";

import { logBrowserError } from "@/shared/lib/logging";

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    logBrowserError(
      {
        component: "error-boundary",
        digest: error.digest,
        durationMs: 0,
        event: "web.client.error",
      },
      error,
      "Web client rendering failed",
    );
  }, [error]);

  return (
    <div className="site-container grid min-h-[72svh] place-items-center pt-24">
      <section className="max-w-xl rounded-3xl border bg-background p-8 text-center shadow-[0_18px_55px_rgb(20_28_105_/_0.08)]">
        <span className="text-sm font-black text-danger">خطای موقت</span>
        <h1 className="mt-3 text-3xl font-black">این صفحه درست بارگذاری نشد</h1>
        <p className="mt-4 text-sm leading-8 text-foreground/60">دوباره تلاش کنید. اگر مشکل ادامه داشت، از صفحه اصلی مسیر دیگری را انتخاب کنید.</p>
        <div className="mt-7 flex flex-wrap justify-center gap-3"><button className="min-h-12 rounded-xl bg-accent px-5 font-black text-background" onClick={reset} type="button">تلاش دوباره</button><Link className="inline-flex min-h-12 items-center rounded-xl border px-5 font-black" href="/">صفحه اصلی</Link></div>
      </section>
    </div>
  );
}
