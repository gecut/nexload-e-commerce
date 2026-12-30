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
import { useInquiryContactForm } from "./contact-form.feature.client";

export function ContactForm({ initialSubject }: { initialSubject: string }) {
  const form = useRef<HTMLFormElement>(null);
  const { errors, isPending, notice, set, submit, values } = useInquiryContactForm(initialSubject);

  return (
    <form
      ref={form}
      className="form-card rounded-surface bg-surface-secondary md:p-block grid gap-5 p-5 md:grid-cols-2"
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
      <FormField error={errors.subject} isRequired label="موضوع">
        <FormInput
          maxLength={inquiryBounds.subject.maxLength}
          minLength={inquiryBounds.subject.minLength}
          onChange={(event) => set("subject", event.target.value)}
          value={values.subject}
        />
      </FormField>
      <FormField className="md:col-span-2" error={errors.message} isRequired label="پیام شما">
        <FormTextArea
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
        ارسال پیام
      </SubmitButton>
      {notice ? (
        <StatusMessage className="md:col-span-2" tone={notice.tone}>
          {notice.text}
        </StatusMessage>
      ) : null}
    </form>
  );
}
