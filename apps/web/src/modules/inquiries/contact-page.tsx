import { Phone as PhoneIcon } from "@solar-icons/react-perf/category/call/Linear";
import { Letter as MailIcon } from "@solar-icons/react-perf/category/messages/Linear";
import { Suspense } from "react";

import { getLandingData } from "@/modules/content/server";
import { Ltr } from "@/shared/ui/ltr";
import { PageHeader } from "@/shared/ui/page-header";
import { SectionHeader } from "@/shared/ui/section-header";

import { contactSubjectFromSearch } from "./_contact-subject";
import { ContactForm } from "./contact-form";

type ContactPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

/** Reads the query inside its own boundary so the rest of the page stays static. */
async function ContactFormWithSubject({ searchParams }: ContactPageProps) {
  return (
    <ContactForm
      initialSubject={contactSubjectFromSearch(await searchParams)}
    />
  );
}

export async function ContactPage({ searchParams }: ContactPageProps) {
  const shell = await getLandingData();

  return (
    <div className="bg-background-secondary pb-section pt-header-clear">
      <div className="site-container gap-block grid items-start lg:grid-cols-[.75fr_1.25fr]">
        <div className="rounded-surface bg-surface text-surface-foreground md:p-block p-6 lg:sticky lg:top-28">
          <PageHeader
            description="پرسش درباره محصول، سفارش، پرداخت یا حساب کاربری را با جزئیات بنویسید. پیام شما در سامانه فروشگاه ذخیره می‌شود تا تیم پشتیبانی آن را پیگیری کند."
            eyebrow="تماس با ما"
            size="display"
            title="پیامتان مستقیم ثبت می‌شود"
          />
          <div className="type-body mt-8 grid gap-3">
            {shell.supportPhone ? (
              <a
                className="rounded-control bg-surface-secondary inline-flex items-center gap-3 p-4 font-semibold"
                dir="ltr"
                href={`tel:${shell.supportPhone}`}
              >
                <PhoneIcon className="size-5" />
                <Ltr>{shell.supportPhone}</Ltr>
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
          <SectionHeader className="mb-5" title="ارسال پیام" />
          <Suspense fallback={<ContactForm initialSubject="" />}>
            <ContactFormWithSubject searchParams={searchParams} />
          </Suspense>
        </div>
      </div>
    </div>
  );
}
