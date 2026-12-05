"use client";

import { formatNumber } from "@/shared/lib/format";
import { SectionHeader } from "@/shared/ui/section-header";

import type { FormState } from "./_types";

export function Review({
  form,
  model,
  color,
  material,
  placement,
}: {
  form: FormState;
  model: string;
  color: string;
  material: string;
  placement: string;
}) {
  return (
    <div>
      <SectionHeader
        className="mb-6"
        description="اطلاعات را بررسی کنید؛ تیم تولید بعد از ارسال امکان‌سنجی و قیمت نهایی را اعلام می‌کند."
        title="بازبینی درخواست"
      />
      <dl className="grid gap-3 type-body">
        {[
          ["نام", form.fullName],
          ["موبایل", form.phone],
          ["لوگو", form.logoName || "بدون لوگو"],
          ["اندازهٔ نسبی", Math.round(form.logoScale * 100) + "%"],
          [
            "موقعیت نسبی",
            form.logoOffset.toFixed(2) + " / " + form.logoY.toFixed(2),
          ],
          ["مدل", model],
          ["متریال", material],
          ["رنگ", color],
          ["جای لوگو", placement],
          ["تعداد", `${formatNumber(form.quantity)} عدد`],
          ["سازمان", form.business || "وارد نشده"],
        ].map(([term, value]) => (
          <div
            key={term}
            className="border-border flex justify-between gap-4 border-b pb-3"
          >
            <dt className="text-muted">{term}</dt>
            <dd className="text-end font-semibold">{value}</dd>
          </div>
        ))}
      </dl>
      {form.notes ? (
        <p className="bg-background mt-4 rounded-card p-3 type-body">
          یادداشت: {form.notes}
        </p>
      ) : null}
      <div className="tone-warning mt-5 rounded-card p-4 type-body">
        قیمت، زمان تولید و امکان ساخت پس از بررسی تیم تولید مشخص می‌شود. این دمو
        هیچ سفارش واقعی ایجاد نمی‌کند.
      </div>
    </div>
  );
}
