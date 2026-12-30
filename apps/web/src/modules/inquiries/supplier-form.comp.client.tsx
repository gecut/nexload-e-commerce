"use client";

import {
  FormField,
  FormInput,
  FormTextArea,
  StatusMessage,
  SubmitButton,
} from "@/shared/ui";

import { useInquirySupplierForm } from "./supplier-form.feature.client";

export function SupplierForm() {
  const { isPending, notice, phoneError, set, submit, values } = useInquirySupplierForm();

  return (
    <form
      className="form-card rounded-surface bg-surface-secondary md:p-block grid gap-4 p-5 md:grid-cols-2"
      onSubmit={(event) => {
        event.preventDefault();
        void submit();
      }}
    >
      <FormField isRequired label="نام و نام خانوادگی">
        <FormInput
          autoComplete="name"
          maxLength={160}
          onChange={(event) => set("fullName", event.target.value)}
          value={values.fullName}
        />
      </FormField>
      <FormField isRequired label="نام مجموعه یا کارگاه">
        <FormInput
          maxLength={180}
          minLength={2}
          onChange={(event) => set("businessName", event.target.value)}
          value={values.businessName}
        />
      </FormField>
      <FormField
        error={phoneError}
        isRequired
        label="شماره موبایل"
      >
        <FormInput
          autoComplete="tel"
          dir="ltr"
          inputMode="tel"
          onChange={(event) => set("phone", event.target.value)}
          placeholder="09123456789"
          value={values.phone}
        />
      </FormField>
      <FormField isRequired label="شهر">
        <FormInput
          maxLength={120}
          minLength={2}
          onChange={(event) => set("city", event.target.value)}
          value={values.city}
        />
      </FormField>
      <FormField label="ایمیل (اختیاری)">
        <FormInput
          autoComplete="email"
          dir="ltr"
          maxLength={320}
          onChange={(event) => set("email", event.target.value)}
          type="email"
          value={values.email}
        />
      </FormField>
      <FormField label="وب‌سایت (اختیاری)">
        <FormInput
          dir="ltr"
          maxLength={500}
          onChange={(event) => set("website", event.target.value)}
          placeholder="https://example.com"
          type="url"
          value={values.website}
        />
      </FormField>
      <FormField isRequired label="گروه محصولات قابل تأمین">
        <FormTextArea
          className="min-h-28"
          maxLength={1000}
          minLength={2}
          onChange={(event) => set("productCategories", event.target.value)}
          value={values.productCategories}
        />
      </FormField>
      <FormField label="ظرفیت تقریبی ماهانه (اختیاری)">
        <FormInput
          maxLength={120}
          onChange={(event) => set("monthlyCapacity", event.target.value)}
          value={values.monthlyCapacity}
        />
      </FormField>
      <FormField className="md:col-span-2" isRequired label="توضیحات همکاری">
        <FormTextArea
          className="min-h-40"
          maxLength={4000}
          minLength={3}
          onChange={(event) => set("message", event.target.value)}
          value={values.message}
        />
      </FormField>
      <SubmitButton
        className="md:col-span-2"
        isPending={isPending}
        pendingLabel="در حال ارسال…"
      >
        ثبت درخواست همکاری
      </SubmitButton>
      {notice ? (
        <StatusMessage className="md:col-span-2" tone={notice.tone}>
          {notice.text}
        </StatusMessage>
      ) : null}
    </form>
  );
}
