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
import {
  MOBILE_ERROR_MESSAGES_FA,
  validateIranMobile,
} from "@nexload-sdk/persian/mobile";

const initialForm = {
  email: "",
  fullName: "",
  message: "",
  phone: "",
  subject: "",
};

export function ContactForm({ initialSubject }: { initialSubject: string }) {
  const [form, setForm] = useState({ ...initialForm, subject: initialSubject });
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<StatusMessageState | null>(null);
  const [phoneError, setPhoneError] = useState<string | null>(null);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage(null);

    // The SDK's mobile rule (Persian digits, +98, 0098 and 9xxxxxxxxx are accepted).
    const mobile = validateIranMobile(form.phone);

    if (!mobile.ok) {
      setPhoneError(MOBILE_ERROR_MESSAGES_FA[mobile.reason]);

      return;
    }

    setPhoneError(null);
    setPending(true);
    try {
      await api.inquiries.submitContact({ ...form, phone: mobile.value });
      setForm(initialForm);
      setMessage({
        text: "پیام شما ثبت شد. همکاران ما پس از بررسی با شما تماس می‌گیرند.",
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
      className="rounded-surface bg-surface shadow-surface md:p-block grid gap-5 border p-5 md:grid-cols-2"
      onSubmit={(event) => void submit(event)}
    >
      <FormField isRequired label="نام و نام خانوادگی">
        <FormInput
          autoComplete="name"
          maxLength={160}
          onChange={(event) =>
            setForm((current) => ({ ...current, fullName: event.target.value }))
          }
          value={form.fullName}
        />
      </FormField>
      <FormField
        error={phoneError ?? undefined}
        isRequired
        label="شماره موبایل"
      >
        <FormInput
          autoComplete="tel"
          dir="ltr"
          inputMode="tel"
          onChange={(event) => {
            setPhoneError(null);
            setForm((current) => ({ ...current, phone: event.target.value }));
          }}
          placeholder="09123456789"
          value={form.phone}
        />
      </FormField>
      <FormField label="ایمیل (اختیاری)">
        <FormInput
          autoComplete="email"
          dir="ltr"
          maxLength={320}
          onChange={(event) =>
            setForm((current) => ({ ...current, email: event.target.value }))
          }
          type="email"
          value={form.email}
        />
      </FormField>
      <FormField isRequired label="موضوع">
        <FormInput
          maxLength={180}
          minLength={2}
          onChange={(event) =>
            setForm((current) => ({ ...current, subject: event.target.value }))
          }
          value={form.subject}
        />
      </FormField>
      <FormField className="md:col-span-2" isRequired label="پیام شما">
        <FormTextArea
          maxLength={4000}
          minLength={3}
          onChange={(event) =>
            setForm((current) => ({ ...current, message: event.target.value }))
          }
          value={form.message}
        />
      </FormField>
      <SubmitButton
        className="md:col-span-2"
        isPending={pending}
        pendingLabel="در حال ارسال…"
      >
        ارسال پیام
      </SubmitButton>
      {message ? (
        <StatusMessage className="md:col-span-2" tone={message.tone}>
          {message.text}
        </StatusMessage>
      ) : null}
    </form>
  );
}
