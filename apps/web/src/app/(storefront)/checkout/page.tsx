import type { Metadata } from "next";

import { Suspense } from "react";

import { CheckoutPanel } from "@/modules/checkout";
import { loadCheckoutPreview } from "@/modules/checkout/server";
import { getSiteChrome } from "@/modules/content/server";
import { requireSession } from "@/shared/lib/session.server";
import { RouteLoading } from "@/shared/ui/route-loading";

export const metadata: Metadata = {
  robots: { follow: false, index: false, },
  title: "تسویه حساب",
};

async function SignedInCheckout() {
  await requireSession("/checkout");
  const [{ legalLinks }, initial] = await Promise.all([getSiteChrome(), loadCheckoutPreview()]);

  return (
    <div className="bg-background-secondary pb-20 pt-28 md:pt-32">
      <div className="site-container">
        <header className="mb-8"><span className="text-sm font-black text-accent">ثبت سفارش امن</span><h1 className="mt-2 text-3xl font-black md:text-5xl">تسویه حساب</h1><p className="mt-3 max-w-2xl text-sm leading-7 text-foreground/60">نشانی، روش ارسال و مبلغ نهایی را مرور کنید؛ سپس برای پرداخت به درگاه منتقل می‌شوید.</p></header>
        <CheckoutPanel initial={initial} legalLinks={legalLinks} />
      </div>
    </div>
  );
}

export default function CheckoutPage() {
  return (
    <Suspense fallback={<RouteLoading />}>
      <SignedInCheckout />
    </Suspense>
  );
}
