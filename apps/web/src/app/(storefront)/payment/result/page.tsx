import type { Metadata } from "next";

import {
  CheckCircle as CheckIcon,
  CloseCircle as CloseIcon,
  DangerTriangle as WarningIcon,
} from "@solar-icons/react-perf/category/ui/Linear";
import { match } from "ts-pattern";

import { paymentResultCopy, readPaymentResult } from "@/modules/checkout";
import { LinkButton } from "@/shared/ui/link-button";

const resultActionClass = "min-h-control-lg rounded-control px-6 font-semibold";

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
    .with("success", () => ({ icon: <CheckIcon className="size-10" />, toneClass: "tone-success" }))
    .with("warning", () => ({ icon: <WarningIcon className="size-9" />, toneClass: "tone-warning" }))
    .with("danger", () => ({ icon: <CloseIcon className="size-9" />, toneClass: "tone-danger" }))
    .exhaustive();

  return (
    <div className="site-container grid page-state-min-height place-items-center pb-section pt-header-clear">
      <section className="w-full max-w-2xl rounded-surface border bg-background p-7 text-center shadow-raised md:p-12">
        <span className={`mx-auto grid size-20 place-items-center rounded-full ${toneClass}`}>{icon}</span>
        <h1 className="mt-7 type-display">{title}</h1>
        <p className="mx-auto mt-4 max-w-xl type-body text-muted">{description}</p>
        <div className="mt-8 flex flex-wrap justify-center gap-inline">
          {orderId ? <LinkButton className={resultActionClass} href={`/profile/orders/${encodeURIComponent(orderId)}`} size="lg">مشاهده سفارش</LinkButton> : <LinkButton className={resultActionClass} href="/profile/orders" size="lg">مشاهده سفارش‌ها</LinkButton>}
          <LinkButton className={resultActionClass} href="/shop" size="lg" variant="outline">بازگشت به فروشگاه</LinkButton>
        </div>
      </section>
    </div>
  );
}
