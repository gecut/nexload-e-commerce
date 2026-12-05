"use client";

import type { ReactNode } from "react";

import { formatNumber } from "@/shared/lib/format";
import { Ltr } from "@/shared/ui/ltr";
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
        description="اطلاعات را بررسی کنید. با «ارسال درخواست» فرم تماس باز می‌شود؛ جزئیات این پیش‌نمایش به آن منتقل نمی‌شود و باید در پیام خود بنویسید."
        title="بازبینی درخواست"
      />
      <dl className="grid gap-3 type-body">
        {([
          ["نام", form.fullName],
          ["موبایل", <Ltr key="phone">{form.phone}</Ltr>],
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
        ] satisfies [string, ReactNode][]).map(([term, value]) => (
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
        قیمت، زمان تولید و امکان ساخت پس از بررسی تیم تولید مشخص می‌شود. این
        پیش‌نمایش هیچ سفارش یا پرداختی ثبت نمی‌کند.
      </div>
    </div>
  );
}
