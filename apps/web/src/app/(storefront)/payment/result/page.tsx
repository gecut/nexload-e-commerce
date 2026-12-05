import type { Metadata } from "next";

import {
  CheckCircle as CheckIcon,
  CloseCircle as CloseIcon,
  DangerTriangle as WarningIcon,
} from "@solar-icons/react-perf/category/ui/Linear";
import { match } from "ts-pattern";

import { paymentResultCopy, readPaymentResult } from "@/modules/checkout";
import { LinkButton } from "@/shared/ui/link-button";
import { PageHeader } from "@/shared/ui/page-header";
import { StatusMessage } from "@/shared/ui/status-message";

const resultActionClass = "min-h-control-lg px-6 font-semibold";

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
  const { icon, iconClass } = match(tone)
    .with("success", () => ({
      icon: <CheckIcon aria-hidden="true" className="size-12" />,
      iconClass: "text-success",
    }))
    .with("warning", () => ({
      icon: <WarningIcon aria-hidden="true" className="size-12" />,
      iconClass: "text-warning",
    }))
    .with("danger", () => ({
      icon: <CloseIcon aria-hidden="true" className="size-12" />,
      iconClass: "text-danger",
    }))
    .exhaustive();

  return (
    <div className="site-container page-state-min-height pb-section pt-header-clear grid place-items-center">
      <section className="rounded-surface bg-background shadow-raised grid w-full max-w-2xl justify-items-center gap-6 border p-7 text-center md:p-12">
        <span className={iconClass}>{icon}</span>
        <PageHeader className="justify-center text-center" title={title} />
        {/* Mounted with the page: the live role may not be announced, the h1 carries the result. */}
        <StatusMessage className="w-full max-w-xl text-start" tone={tone}>
          {description}
        </StatusMessage>
        <div className="gap-inline flex flex-wrap justify-center">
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
