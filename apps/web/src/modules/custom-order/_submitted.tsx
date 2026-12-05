"use client";

import { Button } from "@heroui/react";
import { CheckCircle as CheckIcon } from "@solar-icons/react-perf/category/ui/Linear";

export function Submitted({ onBack }: { onBack: () => void }) {
  return (
    <section className="border-success/30 bg-surface mx-auto max-w-2xl rounded-surface border p-8 text-center shadow-surface md:p-14">
      <div className="tone-success mx-auto grid size-16 place-items-center rounded-full type-page-title">
        <CheckIcon aria-hidden="true" className="size-8" />
      </div>
      <p className="text-success-soft-foreground mt-6 type-body font-semibold">
        درخواست نمایشی ثبت شد
      </p>
      <h2 className="mt-2 type-page-title">قدم بعدی با تیم تولید است</h2>
      <p className="text-muted mx-auto mt-5 max-w-lg type-body">
        در فرایند واقعی، کارشناسان امکان‌سنجی را بررسی می‌کنند، طرح و پیش‌فاکتور
        را برای تأیید شما می‌فرستند و پس از تأیید، پرداخت پیش‌پرداخت انجام
        می‌شود. سپس تولید، تسویهٔ باقی‌مانده و ارسال طبق شرایط تأییدشده انجام
        خواهد شد.
      </p>
      <Button
        className="border-border mt-8 h-auto min-h-12 rounded-control border px-6 font-semibold"
        onPress={onBack}
        type="button"
        variant="outline"
      >
        بازگشت به بازبینی
      </Button>
    </section>
  );
}
