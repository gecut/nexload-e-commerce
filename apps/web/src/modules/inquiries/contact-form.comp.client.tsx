"use client";

import {
  FormField,
  FormInput,
  FormTextArea,
  StatusMessage,
  SubmitButton,
} from "@/shared/ui";

import { useInquiryContactForm } from "./contact-form.feature.client";

export function ContactForm({ initialSubject }: { initialSubject: string }) {
  const { isPending, notice, phoneError, set, submit, values } = useInquiryContactForm(initialSubject);

  return (
    <form
      className="form-card rounded-surface bg-surface-secondary md:p-block grid gap-5 p-5 md:grid-cols-2"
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
      <FormField isRequired label="موضوع">
        <FormInput
          maxLength={180}
          minLength={2}
          onChange={(event) => set("subject", event.target.value)}
          value={values.subject}
        />
      </FormField>
      <FormField className="md:col-span-2" isRequired label="پیام شما">
        <FormTextArea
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
