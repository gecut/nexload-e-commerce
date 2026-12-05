"use client";

import { useState } from "react";

import type { StatusMessageState } from "@/shared/ui/status-message";

import { api, readableApiError } from "@/shared/lib/api.client";
import {
  FormField,
  FormInput,
  FormTextArea,
  SubmitButton,
} from "@/shared/ui/form-controls";
import { StatusMessage } from "@/shared/ui/status-message";

const initialForm = {
  businessName: "",
  city: "",
  email: "",
  fullName: "",
  message: "",
  monthlyCapacity: "",
  phone: "",
  productCategories: "",
  website: "",
};

export function SupplierForm() {
  const [form, setForm] = useState(initialForm);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<StatusMessageState | null>(null);

  function update(key: keyof typeof form, value: string) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setMessage(null);
    try {
      await api.inquiries.submitSupplierApplication(form);
      setForm(initialForm);
      setMessage({
        text: "درخواست همکاری شما ثبت شد. نتیجه بررسی از طریق اطلاعات تماس اعلام می‌شود.",
        tone: "success",
      });
    } catch (error) {
      setMessage({ text: readableApiError(error), tone: "danger" });
    } finally {
      setPending(false);
    }
  }

  return (
    <form
      className="rounded-surface bg-background shadow-raised md:p-block grid gap-4 border p-5 md:grid-cols-2"
      onSubmit={(event) => void submit(event)}
    >
      <FormField isRequired label="نام و نام خانوادگی">
        <FormInput
          autoComplete="name"
          maxLength={160}
          onChange={(event) => update("fullName", event.target.value)}
          value={form.fullName}
        />
      </FormField>
      <FormField isRequired label="نام مجموعه یا کارگاه">
        <FormInput
          maxLength={180}
          minLength={2}
          onChange={(event) => update("businessName", event.target.value)}
          value={form.businessName}
        />
      </FormField>
      <FormField isRequired label="شماره موبایل">
        <FormInput
          autoComplete="tel"
          dir="ltr"
          inputMode="tel"
          onChange={(event) => update("phone", event.target.value)}
          pattern="(?:\+98|0)?9[0-9]{9}"
          placeholder="09123456789"
          value={form.phone}
        />
      </FormField>
      <FormField isRequired label="شهر">
        <FormInput
          maxLength={120}
          minLength={2}
          onChange={(event) => update("city", event.target.value)}
          value={form.city}
        />
      </FormField>
      <FormField label="ایمیل (اختیاری)">
        <FormInput
          autoComplete="email"
          dir="ltr"
          maxLength={320}
          onChange={(event) => update("email", event.target.value)}
          type="email"
          value={form.email}
        />
      </FormField>
      <FormField label="وب‌سایت (اختیاری)">
        <FormInput
          dir="ltr"
          maxLength={500}
          onChange={(event) => update("website", event.target.value)}
          placeholder="https://example.com"
          type="url"
          value={form.website}
        />
      </FormField>
      <FormField isRequired label="گروه محصولات قابل تأمین">
        <FormTextArea
          className="min-h-28"
          maxLength={1000}
          minLength={2}
          onChange={(event) => update("productCategories", event.target.value)}
          value={form.productCategories}
        />
      </FormField>
      <FormField label="ظرفیت تقریبی ماهانه (اختیاری)">
        <FormInput
          maxLength={120}
          onChange={(event) => update("monthlyCapacity", event.target.value)}
          value={form.monthlyCapacity}
        />
      </FormField>
      <FormField className="md:col-span-2" isRequired label="توضیحات همکاری">
        <FormTextArea
          className="min-h-40"
          maxLength={4000}
          minLength={3}
          onChange={(event) => update("message", event.target.value)}
          value={form.message}
        />
      </FormField>
      <SubmitButton
        className="md:col-span-2"
        isPending={pending}
        pendingLabel="در حال ارسال…"
      >
        ثبت درخواست همکاری
      </SubmitButton>
      {message ? (
        <StatusMessage className="md:col-span-2" tone={message.tone}>
          {message.text}
        </StatusMessage>
      ) : null}
    </form>
  );
}
