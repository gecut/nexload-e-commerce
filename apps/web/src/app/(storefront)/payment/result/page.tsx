import {
  CheckCircle as CheckIcon,
  CloseCircle as CloseIcon,
} from "@solar-icons/react-perf/category/ui/Linear";
import Link from "next/link";


import type { Metadata } from "next";

export const metadata: Metadata = {
  robots: { follow: false, index: false, },
  title: "نتیجه پرداخت",
};

type PaymentResultPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>
};

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export default async function PaymentResultPage({ searchParams }: PaymentResultPageProps) {
  const query = await searchParams;
  const outcome = first(query.outcome);
  const orderId = first(query.orderId);
  const succeeded = outcome === "succeeded";
  const cancelled = outcome === "cancelled";
  const title = succeeded
    ? "پرداخت با موفقیت تأیید شد"
    : cancelled
      ? "پرداخت انجام نشد"
      : outcome === "failed"
        ? "پرداخت تأیید نشد"
        : "نتیجه پرداخت قابل تأیید نیست";
  const description = succeeded
    ? "سفارش شما ثبت شده و وضعیت پرداخت آن در حساب کاربری به‌روزرسانی شد."
    : cancelled
      ? "پرداخت لغو شد یا در درگاه کامل نشد. از صفحه سفارش می‌توانید دوباره تلاش کنید."
      : "تأیید نهایی پرداخت انجام نشد. پیش از پرداخت دوباره، وضعیت سفارش را در حساب خود بررسی کنید.";

  return (
    <div className="site-container grid min-h-[72svh] place-items-center pb-20 pt-32">
      <section className="w-full max-w-2xl rounded-3xl border bg-background p-7 text-center shadow-[0_22px_70px_rgb(20_28_105_/_0.1)] md:p-12">
        <span className={`mx-auto grid size-20 place-items-center rounded-full ${succeeded ? "bg-success/10 text-success-soft-foreground" : "bg-danger/10 text-danger"}`}>{succeeded ? <CheckIcon className="size-10" /> : <CloseIcon className="size-9" />}</span>
        <h1 className="mt-7 text-3xl font-black md:text-5xl">{title}</h1>
        <p className="mx-auto mt-4 max-w-xl text-sm leading-8 text-foreground/58 md:text-base">{description}</p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          {orderId ? <Link className="inline-flex min-h-13 items-center rounded-xl bg-accent px-6 font-black text-background" href={`/profile/orders/${encodeURIComponent(orderId)}`}>مشاهده سفارش</Link> : <Link className="inline-flex min-h-13 items-center rounded-xl bg-accent px-6 font-black text-background" href="/profile/orders">مشاهده سفارش‌ها</Link>}
          <Link className="inline-flex min-h-13 items-center rounded-xl border px-6 font-black" href="/shop">بازگشت به فروشگاه</Link>
        </div>
      </section>
    </div>
  );
}
