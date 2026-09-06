"use client";

import Image from "next/image";
import Link from "next/link";
import { useState, useSyncExternalStore } from "react";

import { siteAssets } from "@/shared/config/site";
import { api, readableApiError } from "@/shared/lib/api.client";
import { FormField, FormInput, SubmitButton } from "@/shared/ui/form-controls";
import { ArrowLeftIcon, CheckIcon } from "@/shared/ui/icons";

export type AuthMode = "choice" | "complete-profile" | "login-otp" | "login-password" | "reset-password" | "verify";

type OtpState = { challengeToken: string; phone: string };
const otpStorageKey = "kolahatbox:otp-login";

function subscribeToOtpStorage(onStoreChange: () => void) {
  window.addEventListener("storage", onStoreChange);
  return () => window.removeEventListener("storage", onStoreChange);
}

function readOtpStorage() {
  return sessionStorage.getItem(otpStorageKey);
}

function readOtpServerSnapshot() {
  return null;
}

function parseOtpState(value: string | null): OtpState | null {
  if (!value) return null;
  try {
    const parsed: unknown = JSON.parse(value);
    if (
      typeof parsed === "object"
      && parsed !== null
      && "challengeToken" in parsed
      && typeof parsed.challengeToken === "string"
      && "phone" in parsed
      && typeof parsed.phone === "string"
    ) {
      return { challengeToken: parsed.challengeToken, phone: parsed.phone, };
    }
  } catch {
    return null;
  }
  return null;
}

export function AuthPage({ mode }: { mode: AuthMode }) {
  return (
    <div className="min-h-[80dvh] bg-background-secondary pb-20 pt-28 md:pt-32">
      <div className="site-container grid min-h-[36rem] overflow-hidden rounded-3xl border bg-surface shadow-surface lg:grid-cols-[.9fr_1.1fr]">
        <div className="relative hidden min-h-full overflow-hidden bg-brand-ink lg:block"><Image alt="کلاهت‌باکس" className="object-cover opacity-35" fill priority sizes="40vw" src={siteAssets.heroBackground} /><div className="absolute inset-0 bg-gradient-to-t from-brand-ink via-accent/70 to-transparent" /><div className="absolute inset-x-10 bottom-10 text-background"><Image alt="" height={42} src={siteAssets.logo} width={42} /><h2 className="mt-5 text-3xl font-black leading-relaxed">حساب شما، مرکز خرید و پیگیری سفارش‌هاست.</h2><ul className="mt-6 grid gap-3 text-sm text-background/70">{["سبد و علاقه‌مندی‌های همگام", "مدیریت نشانی‌های تحویل", "پیگیری سفارش و پرداخت", "اعلان‌های مرتبط با سفارش"].map((item) => <li key={item} className="flex gap-2"><CheckIcon className="size-5 text-accent-on-brand" />{item}</li>)}</ul></div></div>
        <div className="flex items-center p-5 sm:p-8 md:p-12"><div className="mx-auto w-full max-w-md"><AuthContent mode={mode} /></div></div>
      </div>
    </div>
  );
}

function AuthContent({ mode }: { mode: AuthMode }) {
  if (mode === "choice") return <AuthChoice />;
  if (mode === "login-password") return <PasswordLogin />;
  if (mode === "login-otp") return <OtpRequest />;
  if (mode === "verify") return <OtpVerify />;
  if (mode === "complete-profile") return <CompleteProfile />;
  return <ResetPassword />;
}

function AuthHeader({ description, title }: { description: string; title: string }) {
  return <header className="mb-7"><Link className="mb-6 inline-flex items-center gap-2 text-sm font-black text-accent" href="/auth"><ArrowLeftIcon className="size-4 rotate-180" />روش‌های ورود</Link><h1 className="text-3xl font-black">{title}</h1><p className="mt-3 text-sm leading-7 text-foreground/60">{description}</p></header>;
}

function AuthChoice() {
  return <div><h1 className="text-3xl font-black">ورود یا ثبت‌نام</h1><p className="mt-3 text-sm leading-7 text-foreground/60">با شماره موبایل وارد شوید. اگر حسابی ندارید، ورود با کد یک‌بارمصرف حساب شما را می‌سازد.</p><div className="mt-8 grid gap-3"><AuthLink href="/auth/login-otp" label="ورود با کد یک‌بارمصرف" primary /><AuthLink href="/auth/login-password" label="ورود با رمز عبور" /><AuthLink href="/auth/reset-password" label="فراموشی یا تنظیم رمز عبور" /></div><p className="mt-7 text-center text-xs leading-6 text-foreground/60">با ادامه، فقط اطلاعات لازم برای حساب و سفارش‌ها نگهداری می‌شود.</p></div>;
}

function AuthLink({ href, label, primary = false }: { href: string; label: string; primary?: boolean }) {
  return <Link className={`inline-flex min-h-14 items-center justify-between rounded-xl px-5 font-black ${primary ? "bg-accent text-background shadow-[0_12px_28px_rgb(55_72_245_/_0.22)]" : "border hover:border-accent hover:text-accent"}`} href={href}>{label}<ArrowLeftIcon className="size-5" /></Link>;
}

function PasswordLogin() {
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setMessage(null);
    try {
      const result = await api.auth.loginWithPassword({ password, phone });
      window.location.assign(result.requiresProfileCompletion ? "/auth/complete-profile" : "/profile");
    } catch (error) {
      setMessage(readableApiError(error));
      setPending(false);
    }
  }

  return <><AuthHeader description="شماره موبایل و رمز عبور حساب خود را وارد کنید." title="ورود با رمز عبور" /><form className="grid gap-5" onSubmit={(event) => void submit(event)}><PhoneField onChange={setPhone} value={phone} /><FormField isRequired label="رمز عبور"><FormInput autoComplete="current-password" minLength={8} onChange={(event) => setPassword(event.target.value)} type="password" value={password} /></FormField><SubmitButton isPending={pending} pendingLabel="در حال ورود…">ورود</SubmitButton>{message ? <Message text={message} /> : null}<Link className="text-center text-sm font-black text-accent" href="/auth/reset-password">رمز عبور را فراموش کرده‌ام</Link></form></>;
}

function OtpRequest() {
  const [phone, setPhone] = useState("");
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setMessage(null);
    try {
      const result = await api.auth.requestOtp({ phone });
      sessionStorage.setItem(otpStorageKey, JSON.stringify({ challengeToken: result.challengeToken, phone, } satisfies OtpState));
      window.location.assign("/auth/verify");
    } catch (error) {
      setMessage(readableApiError(error));
      setPending(false);
    }
  }

  return <><AuthHeader description="کد شش‌رقمی ورود به شماره شما ارسال می‌شود." title="ورود با کد یک‌بارمصرف" /><form className="grid gap-5" onSubmit={(event) => void submit(event)}><PhoneField onChange={setPhone} value={phone} /><SubmitButton isPending={pending} pendingLabel="در حال ارسال…">دریافت کد</SubmitButton>{message ? <Message text={message} /> : null}</form></>;
}

function OtpVerify() {
  const storedOtp = useSyncExternalStore(
    subscribeToOtpStorage,
    readOtpStorage,
    readOtpServerSnapshot,
  );
  const otp = parseOtpState(storedOtp);
  const [code, setCode] = useState("");
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!otp) return;
    setPending(true);
    setMessage(null);
    try {
      const result = await api.auth.verifyOtp({ ...otp, code, });
      sessionStorage.removeItem(otpStorageKey);
      window.location.assign(
        result.isNewCustomer || result.requiresProfileCompletion
          ? "/auth/complete-profile"
          : "/profile"
      );
    } catch (error) {
      setMessage(readableApiError(error));
      setPending(false);
    }
  }

  if (!otp) return <><AuthHeader description="درخواست ورود معتبری در این مرورگر پیدا نشد." title="تأیید شماره موبایل" /><AuthLink href="/auth/login-otp" label="دریافت کد جدید" primary /></>;
  return <><AuthHeader description={`کد ارسال‌شده به ${otp.phone} را وارد کنید.`} title="تأیید کد" /><form className="grid gap-5" onSubmit={(event) => void submit(event)}><FormField isRequired label="کد شش‌رقمی"><FormInput autoComplete="one-time-code" className="text-center text-2xl tracking-[.5em]" dir="ltr" inputMode="numeric" maxLength={6} onChange={(event) => setCode(event.target.value.replace(/\D/gu, ""))} pattern="[0-9]{6}" value={code} /></FormField><SubmitButton isDisabled={code.length !== 6} isPending={pending} pendingLabel="در حال بررسی…">تأیید و ورود</SubmitButton>{message ? <Message text={message} /> : null}</form></>;
}

function CompleteProfile() {
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    try {
      await api.customers.completeProfile({ firstName, lastName });
      window.location.assign("/profile");
    } catch (error) {
      setMessage(readableApiError(error));
      setPending(false);
    }
  }

  return <><AuthHeader description="برای نمایش درست سفارش‌ها، نام خود را تکمیل کنید." title="تکمیل حساب" /><form className="grid gap-5 sm:grid-cols-2" onSubmit={(event) => void submit(event)}><FormField isRequired label="نام"><FormInput autoComplete="given-name" maxLength={100} onChange={(event) => setFirstName(event.target.value)} value={firstName} /></FormField><FormField isRequired label="نام خانوادگی"><FormInput autoComplete="family-name" maxLength={100} onChange={(event) => setLastName(event.target.value)} value={lastName} /></FormField><SubmitButton className="sm:col-span-2" isPending={pending} pendingLabel="در حال ذخیره…">ذخیره و ادامه</SubmitButton>{message ? <div className="sm:col-span-2"><Message text={message} /></div> : null}</form></>;
}

function ResetPassword() {
  const [phone, setPhone] = useState("");
  const [challengeToken, setChallengeToken] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setMessage(null);
    try {
      if (!challengeToken) {
        const result = await api.auth.requestPasswordReset({ phone });
        setChallengeToken(result.challengeToken);
        setMessage("کد تأیید ارسال شد. کد و رمز جدید را وارد کنید.");
        setPending(false);
        return;
      }
      const result = await api.auth.resetPassword({ challengeToken, code, password, phone });
      window.location.assign(result.requiresProfileCompletion ? "/auth/complete-profile" : "/profile");
    } catch (error) {
      setMessage(readableApiError(error));
      setPending(false);
    }
  }

  return <><AuthHeader description="پس از تأیید شماره موبایل، رمز جدید ذخیره می‌شود." title="تنظیم رمز عبور" /><form className="grid gap-5" onSubmit={(event) => void submit(event)}><PhoneField disabled={Boolean(challengeToken)} onChange={setPhone} value={phone} />{challengeToken ? <><FormField isRequired label="کد شش‌رقمی"><FormInput autoComplete="one-time-code" className="text-center text-xl tracking-[.4em]" dir="ltr" inputMode="numeric" maxLength={6} onChange={(event) => setCode(event.target.value.replace(/\D/gu, ""))} value={code} /></FormField><FormField isRequired label="رمز جدید"><FormInput autoComplete="new-password" minLength={8} onChange={(event) => setPassword(event.target.value)} type="password" value={password} /></FormField></> : null}<SubmitButton isDisabled={challengeToken ? code.length !== 6 || password.length < 8 : false} isPending={pending} pendingLabel="در حال بررسی…">{challengeToken ? "ذخیره رمز جدید" : "دریافت کد تأیید"}</SubmitButton>{message ? <Message text={message} /> : null}</form></>;
}

function PhoneField({ disabled = false, onChange, value }: { disabled?: boolean; onChange: (value: string) => void; value: string }) {
  return <FormField isDisabled={disabled} isRequired label="شماره موبایل"><FormInput autoComplete="tel" dir="ltr" inputMode="tel" onChange={(event) => onChange(event.target.value)} pattern="(?:\+98|0)?9[0-9]{9}" placeholder="09123456789" value={value} /></FormField>;
}

function Message({ text }: { text: string }) {
  return <p aria-live="polite" className="rounded-xl bg-overlay px-4 py-3 text-sm leading-7 text-foreground/70">{text}</p>;
}
