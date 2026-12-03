import { Phone as PhoneIcon } from "@solar-icons/react-perf/category/call/Linear";
import { Letter as MailIcon } from "@solar-icons/react-perf/category/messages/Linear";

import { getLandingData } from "@/modules/content/server";

import { ContactForm } from "./contact-form";


export async function ContactPage() {
  const shell = await getLandingData();

  return (
    <div className="bg-background-secondary pb-20 pt-28 md:pt-32">
      <div className="site-container grid items-start gap-8 lg:grid-cols-[.75fr_1.25fr]">
        <div className="rounded-3xl bg-surface p-6 text-surface-foreground md:p-8 lg:sticky lg:top-28"><span className="text-sm font-black text-accent">تماس با ما</span><h1 className="mt-3 text-3xl font-black leading-[1.55] md:text-5xl">پیامتان مستقیم ثبت می‌شود</h1><p className="mt-4 text-sm leading-8 text-muted">پرسش درباره محصول، سفارش، پرداخت یا حساب کاربری را با جزئیات بنویسید. پیام شما در سامانه فروشگاه ذخیره می‌شود تا تیم پشتیبانی آن را پیگیری کند.</p><div className="mt-8 grid gap-3 text-sm">{shell.supportPhone ? <a className="inline-flex items-center gap-3 rounded-xl bg-surface-secondary p-4 font-black" dir="ltr" href={`tel:${shell.supportPhone}`}><PhoneIcon className="size-5" />{shell.supportPhone}</a> : null}{shell.supportEmail ? <a className="inline-flex items-center gap-3 rounded-xl bg-surface-secondary p-4 font-black" dir="ltr" href={`mailto:${shell.supportEmail}`}><MailIcon className="size-5" />{shell.supportEmail}</a> : null}</div></div>
        <div><h2 className="mb-5 text-2xl font-black">ارسال پیام</h2><ContactForm /></div>
      </div>
    </div>
  );
}
