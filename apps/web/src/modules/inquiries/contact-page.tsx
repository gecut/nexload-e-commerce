import { Phone as PhoneIcon } from "@solar-icons/react-perf/category/call/Linear";
import { Letter as MailIcon } from "@solar-icons/react-perf/category/messages/Linear";

import { getLandingData } from "@/modules/content/server";

import { ContactForm } from "./contact-form";


export async function ContactPage() {
  const shell = await getLandingData();

  return (
    <div className="bg-background-secondary pb-section pt-header-clear">
      <div className="site-container grid items-start gap-block lg:grid-cols-[.75fr_1.25fr]">
        <div className="rounded-surface bg-surface p-6 text-surface-foreground md:p-block lg:sticky lg:top-28"><span className="type-body font-semibold text-accent">تماس با ما</span><h1 className="mt-3 type-display">پیامتان مستقیم ثبت می‌شود</h1><p className="mt-4 type-body text-muted">پرسش درباره محصول، سفارش، پرداخت یا حساب کاربری را با جزئیات بنویسید. پیام شما در سامانه فروشگاه ذخیره می‌شود تا تیم پشتیبانی آن را پیگیری کند.</p><div className="mt-8 grid gap-3 type-body">{shell.supportPhone ? <a className="inline-flex items-center gap-3 rounded-control bg-surface-secondary p-4 font-semibold" dir="ltr" href={`tel:${shell.supportPhone}`}><PhoneIcon className="size-5" />{shell.supportPhone}</a> : null}{shell.supportEmail ? <a className="inline-flex items-center gap-3 rounded-control bg-surface-secondary p-4 font-semibold" dir="ltr" href={`mailto:${shell.supportEmail}`}><MailIcon className="size-5" />{shell.supportEmail}</a> : null}</div></div>
        <div><h2 className="mb-5 type-page-title">ارسال پیام</h2><ContactForm /></div>
      </div>
    </div>
  );
}
