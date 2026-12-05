import { Phone as PhoneIcon } from "@solar-icons/react-perf/category/call/Linear";
import { Letter as MailIcon } from "@solar-icons/react-perf/category/messages/Linear";

import { getLandingData } from "@/modules/content/server";

import { ContactForm } from "./contact-form";

export async function ContactPage() {
  const shell = await getLandingData();

  return (
    <div className="bg-background-secondary pb-section pt-header-clear">
      <div className="site-container gap-block grid items-start lg:grid-cols-[.75fr_1.25fr]">
        <div className="rounded-surface bg-surface text-surface-foreground md:p-block p-6 lg:sticky lg:top-28">
          <span className="type-body text-accent font-semibold">
            تماس با ما
          </span>
          <h1 className="type-display mt-3">پیامتان مستقیم ثبت می‌شود</h1>
          <p className="type-body text-muted mt-4">
            پرسش درباره محصول، سفارش، پرداخت یا حساب کاربری را با جزئیات
            بنویسید. پیام شما در سامانه فروشگاه ذخیره می‌شود تا تیم پشتیبانی آن
            را پیگیری کند.
          </p>
          <div className="type-body mt-8 grid gap-3">
            {shell.supportPhone ? (
              <a
                className="rounded-control bg-surface-secondary inline-flex items-center gap-3 p-4 font-semibold"
                dir="ltr"
                href={`tel:${shell.supportPhone}`}
              >
                <PhoneIcon className="size-5" />
                {shell.supportPhone}
              </a>
            ) : null}
            {shell.supportEmail ? (
              <a
                className="rounded-control bg-surface-secondary inline-flex items-center gap-3 p-4 font-semibold"
                dir="ltr"
                href={`mailto:${shell.supportEmail}`}
              >
                <MailIcon className="size-5" />
                {shell.supportEmail}
              </a>
            ) : null}
          </div>
        </div>
        <div>
          <h2 className="type-page-title mb-5">ارسال پیام</h2>
          <ContactForm />
        </div>
      </div>
    </div>
  );
}
