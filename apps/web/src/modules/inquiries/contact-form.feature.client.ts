"use client";

import { browserApi } from "@/shared/lib/client";

import { useInquiryForm } from "./_form.feature.client";

const empty = {
  email: "",
  fullName: "",
  message: "",
  phone: "",
  subject: "",
};

/** The message of a visitor to the shop. The subject can come with the link that led here. */
export function useInquiryContactForm(initialSubject: string) {
  return useInquiryForm({
    empty,
    initial: { ...empty, subject: initialSubject },
    send: (values) => browserApi.inquiries.submitContact(values),
    sentText: "پیام شما ثبت شد. همکاران ما پس از بررسی با شما تماس می‌گیرند.",
  });
}
