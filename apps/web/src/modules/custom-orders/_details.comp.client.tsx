"use client";

import { FormField, FormInput, FormTextArea, SectionHeader } from "@/shared/ui";

import type { CustomOrderFieldSetter, CustomOrderFormState } from "./_form.types";

export function CustomOrderDetails({ form, set }: { form: CustomOrderFormState; set: CustomOrderFieldSetter }) {
  return (
    <div>
      <SectionHeader
        className="mb-6"
        description="اطلاعات در همین صفحه می‌ماند و به سرور ارسال نمی‌شود."
        title="اطلاعات سفارش"
      />
      <div className="grid gap-4">
        <FormField isRequired label="نام و نام خانوادگی">
          <FormInput
            autoComplete="name"
            maxLength={160}
            onChange={(e) => set("fullName", e.target.value)}
            value={form.fullName}
          />
        </FormField>
        <FormField label="نام سازمان یا برند">
          <FormInput
            autoComplete="organization"
            maxLength={180}
            onChange={(e) => set("business", e.target.value)}
            value={form.business}
          />
        </FormField>
        <FormField isRequired label="شماره موبایل">
          <FormInput
            autoComplete="tel"
            dir="ltr"
            inputMode="tel"
            maxLength={24}
            onChange={(e) => set("phone", e.target.value)}
            placeholder="09123456789"
            value={form.phone}
          />
        </FormField>
        <FormField label="یادداشت تکمیلی">
          <FormTextArea
            maxLength={4000}
            onChange={(e) => set("notes", e.target.value)}
            value={form.notes}
          />
        </FormField>
      </div>
    </div>
  );
}
