"use client";

import { useRef } from "react";

import {
  FormField,
  FormInput,
  FormTextArea,
  StatusMessage,
  SubmitButton,
  submitWithFocus,
} from "@/shared/ui";

import { inquiryBounds } from "./_bounds.constants";
import { useInquirySupplierForm } from "./supplier-form.feature.client";

export function SupplierForm() {
  const form = useRef<HTMLFormElement>(null);
  const { errors, isPending, notice, set, submit, values } = useInquirySupplierForm();

  return (
    <form
      ref={form}
      className="form-card rounded-surface bg-surface-secondary md:p-block grid gap-4 p-5 md:grid-cols-2"
      onSubmit={(event) => {
        event.preventDefault();
        submitWithFocus(form.current, submit);
      }}
    >
      <FormField error={errors.fullName} isRequired label="نام و نام خانوادگی">
        <FormInput
          autoComplete="name"
          maxLength={inquiryBounds.fullName.maxLength}
          onChange={(event) => set("fullName", event.target.value)}
          value={values.fullName}
        />
      </FormField>
      <FormField error={errors.businessName} isRequired label="نام مجموعه یا کارگاه">
        <FormInput
          maxLength={inquiryBounds.businessName.maxLength}
          minLength={inquiryBounds.businessName.minLength}
          onChange={(event) => set("businessName", event.target.value)}
          value={values.businessName}
        />
      </FormField>
      <FormField
        error={errors.phone}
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
      <FormField error={errors.city} isRequired label="شهر">
        <FormInput
          maxLength={inquiryBounds.city.maxLength}
          minLength={inquiryBounds.city.minLength}
          onChange={(event) => set("city", event.target.value)}
          value={values.city}
        />
      </FormField>
      <FormField error={errors.email} label="ایمیل (اختیاری)">
        <FormInput
          autoComplete="email"
          dir="ltr"
          maxLength={inquiryBounds.email.maxLength}
          onChange={(event) => set("email", event.target.value)}
          type="email"
          value={values.email}
        />
      </FormField>
      <FormField error={errors.website} label="وب‌سایت (اختیاری)">
        <FormInput
          dir="ltr"
          maxLength={inquiryBounds.website.maxLength}
          onChange={(event) => set("website", event.target.value)}
          placeholder="https://example.com"
          type="url"
          value={values.website}
        />
      </FormField>
      <FormField error={errors.productCategories} isRequired label="گروه محصولات قابل تأمین">
        <FormTextArea
          className="min-h-28"
          maxLength={inquiryBounds.productCategories.maxLength}
          minLength={inquiryBounds.productCategories.minLength}
          onChange={(event) => set("productCategories", event.target.value)}
          value={values.productCategories}
        />
      </FormField>
      <FormField error={errors.monthlyCapacity} label="ظرفیت تقریبی ماهانه (اختیاری)">
        <FormInput
          maxLength={inquiryBounds.monthlyCapacity.maxLength}
          onChange={(event) => set("monthlyCapacity", event.target.value)}
          value={values.monthlyCapacity}
        />
      </FormField>
      <FormField className="md:col-span-2" error={errors.message} isRequired label="توضیحات همکاری">
        <FormTextArea
          className="min-h-40"
          maxLength={inquiryBounds.message.maxLength}
          minLength={inquiryBounds.message.minLength}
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
