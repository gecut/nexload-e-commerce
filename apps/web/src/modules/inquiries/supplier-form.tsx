"use client";

import { CheckCircle as CheckIcon } from "@solar-icons/react-perf/category/ui/Linear";
import { useState } from "react";

import { api, readableApiError } from "@/shared/lib/api.client";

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
  const [message, setMessage] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  function update(key: keyof typeof form, value: string) {
    setForm((current) => ({ ...current, [key]: value, }));
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setMessage(null);
    try {
      await api.inquiries.submitSupplierApplication(form);
      setForm(initialForm);
      setSent(true);
      setMessage("درخواست همکاری شما ثبت شد. نتیجه بررسی از طریق اطلاعات تماس اعلام می‌شود.");
    } catch (error) {
      setSent(false);
      setMessage(readableApiError(error));
    } finally {
      setPending(false);
    }
  }

  return (
    <form className="grid gap-4 rounded-3xl border bg-background p-5 shadow-[0_18px_55px_rgb(20_28_105_/_0.08)] md:grid-cols-2 md:p-8" onSubmit={(event) => void submit(event)}>
      <Field label="نام و نام خانوادگی"><input autoComplete="name" className="field" maxLength={160} onChange={(event) => update("fullName", event.target.value)} required value={form.fullName} /></Field>
      <Field label="نام مجموعه یا کارگاه"><input className="field" maxLength={180} minLength={2} onChange={(event) => update("businessName", event.target.value)} required value={form.businessName} /></Field>
      <Field label="شماره موبایل"><input autoComplete="tel" className="field" dir="ltr" inputMode="tel" onChange={(event) => update("phone", event.target.value)} pattern="(?:\+98|0)?9[0-9]{9}" placeholder="09123456789" required value={form.phone} /></Field>
      <Field label="شهر"><input className="field" maxLength={120} minLength={2} onChange={(event) => update("city", event.target.value)} required value={form.city} /></Field>
      <Field label="ایمیل (اختیاری)"><input autoComplete="email" className="field" dir="ltr" maxLength={320} onChange={(event) => update("email", event.target.value)} type="email" value={form.email} /></Field>
      <Field label="وب‌سایت (اختیاری)"><input className="field" dir="ltr" maxLength={500} onChange={(event) => update("website", event.target.value)} placeholder="https://example.com" type="url" value={form.website} /></Field>
      <Field label="گروه محصولات قابل تأمین"><textarea className="field min-h-28 resize-y" maxLength={1000} minLength={2} onChange={(event) => update("productCategories", event.target.value)} required value={form.productCategories} /></Field>
      <Field label="ظرفیت تقریبی ماهانه (اختیاری)"><input className="field" maxLength={120} onChange={(event) => update("monthlyCapacity", event.target.value)} value={form.monthlyCapacity} /></Field>
      <Field className="md:col-span-2" label="توضیحات همکاری"><textarea className="field min-h-40 resize-y" maxLength={4000} minLength={3} onChange={(event) => update("message", event.target.value)} required value={form.message} /></Field>
      <button className="min-h-14 rounded-xl bg-accent px-6 font-semibold text-background shadow-[0_12px_28px_rgb(55_72_245_/_0.22)] disabled:opacity-50 md:col-span-2" disabled={pending} type="submit">{pending ? "در حال ارسال…" : "ثبت درخواست همکاری"}</button>
      {message ? <p aria-live="polite" className={`flex items-start gap-2 rounded-xl px-4 py-3 type-body md:col-span-2 ${sent ? "bg-success/10 text-success-soft-foreground" : "bg-danger/8 text-danger"}`}>{sent ? <CheckIcon className="mt-1 size-4 shrink-0" /> : null}{message}</p> : null}
    </form>
  );
}

function Field({ children, className = "", label }: { children: React.ReactNode; className?: string; label: string }) {
  return <label className={`grid gap-2 type-body font-semibold ${className}`}>{label}{children}</label>;
}
