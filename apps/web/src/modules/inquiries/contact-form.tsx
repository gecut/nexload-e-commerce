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
  email: "",
  fullName: "",
  message: "",
  phone: "",
  subject: "",
};

export function ContactForm() {
  const [form, setForm] = useState(initialForm);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<StatusMessageState | null>(null);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setMessage(null);
    try {
      await api.inquiries.submitContact(form);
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
      <FormField isRequired label="شماره موبایل">
        <FormInput
          autoComplete="tel"
          dir="ltr"
          inputMode="tel"
          onChange={(event) =>
            setForm((current) => ({ ...current, phone: event.target.value }))
          }
          pattern="(?:\+98|0)?9[0-9]{9}"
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
