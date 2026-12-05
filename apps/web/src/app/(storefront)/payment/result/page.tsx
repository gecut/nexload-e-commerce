import type { Metadata } from "next";

import {
  CheckCircle as CheckIcon,
  CloseCircle as CloseIcon,
  DangerTriangle as WarningIcon,
} from "@solar-icons/react-perf/category/ui/Linear";
import Link from "next/link";
import { match } from "ts-pattern";

import { paymentResultCopy, readPaymentResult } from "@/modules/checkout";

export const metadata: Metadata = {
  robots: { follow: false, index: false, },
  title: "نتیجه پرداخت",
};

type PaymentResultPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>
};

export default async function PaymentResultPage({ searchParams }: PaymentResultPageProps) {
  const result = readPaymentResult(await searchParams);
  const { orderId } = result;
  const { description, title, tone } = paymentResultCopy(result);
  const { icon, toneClass } = match(tone)
    .with("success", () => ({ icon: <CheckIcon className="size-10" />, toneClass: "bg-success/10 text-success-soft-foreground" }))
    .with("warning", () => ({ icon: <WarningIcon className="size-9" />, toneClass: "bg-warning/10 text-warning-soft-foreground" }))
    .with("danger", () => ({ icon: <CloseIcon className="size-9" />, toneClass: "bg-danger/10 text-danger-soft-foreground" }))
    .exhaustive();

  return (
    <div className="site-container grid min-h-[72svh] place-items-center pb-section pt-32">
      <section className="w-full max-w-2xl rounded-surface border bg-background p-7 text-center shadow-raised md:p-12">
        <span className={`mx-auto grid size-20 place-items-center rounded-full ${toneClass}`}>{icon}</span>
        <h1 className="mt-7 type-display">{title}</h1>
        <p className="mx-auto mt-4 max-w-xl type-body text-muted">{description}</p>
        <div className="mt-8 flex flex-wrap justify-center gap-inline">
          {orderId ? <Link className="inline-flex min-h-13 items-center rounded-control bg-accent px-6 font-semibold text-background" href={`/profile/orders/${encodeURIComponent(orderId)}`}>مشاهده سفارش</Link> : <Link className="inline-flex min-h-13 items-center rounded-control bg-accent px-6 font-semibold text-background" href="/profile/orders">مشاهده سفارش‌ها</Link>}
          <Link className="inline-flex min-h-13 items-center rounded-control border px-6 font-semibold" href="/shop">بازگشت به فروشگاه</Link>
        </div>
      </section>
    </div>
  );
}
