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
  robots: { follow: false, index: false },
  title: "نتیجه پرداخت",
};

type PaymentResultPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function PaymentResultPage({
  searchParams,
}: PaymentResultPageProps) {
  const result = readPaymentResult(await searchParams);
  const { orderId } = result;
  const { description, title, tone } = paymentResultCopy(result);
  const { icon, toneClass } = match(tone)
    .with("success", () => ({
      icon: <CheckIcon className="size-10" />,
      toneClass: "tone-success",
    }))
    .with("warning", () => ({
      icon: <WarningIcon className="size-9" />,
      toneClass: "tone-warning",
    }))
    .with("danger", () => ({
      icon: <CloseIcon className="size-9" />,
      toneClass: "tone-danger",
    }))
    .exhaustive();

  return (
    <div className="site-container page-state-min-height pb-section pt-header-clear grid place-items-center">
      <section className="rounded-surface bg-background shadow-raised w-full max-w-2xl border p-7 text-center md:p-12">
        <span
          className={`mx-auto grid size-20 place-items-center rounded-full ${toneClass}`}
        >
          {icon}
        </span>
        <h1 className="type-display mt-7">{title}</h1>
        <p className="type-body text-muted mx-auto mt-4 max-w-xl">
          {description}
        </p>
        <div className="gap-inline mt-8 flex flex-wrap justify-center">
          {orderId ? (
            <LinkButton
              className={resultActionClass}
              href={`/profile/orders/${encodeURIComponent(orderId)}`}
              size="lg"
            >
              مشاهده سفارش
            </LinkButton>
          ) : (
            <LinkButton
              className={resultActionClass}
              href="/profile/orders"
              size="lg"
            >
              مشاهده سفارش‌ها
            </LinkButton>
          )}
          <LinkButton
            className={resultActionClass}
            href="/shop"
            size="lg"
            variant="outline"
          >
            بازگشت به فروشگاه
          </LinkButton>
        </div>
      </section>
    </div>
  );
}
