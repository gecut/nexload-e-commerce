"use client";

import { browserApi } from "@/shared/lib/client";

import { useInquiryForm } from "./_form.feature.client";

const empty = {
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

/** The application of a supplier who wants to work with the shop. */
export function useInquirySupplierForm() {
  return useInquiryForm({
    empty,
    send: (values) => browserApi.inquiries.submitSupplierApplication(values),
    sentText: "درخواست همکاری شما ثبت شد. نتیجه بررسی از طریق اطلاعات تماس اعلام می‌شود.",
  });
}
