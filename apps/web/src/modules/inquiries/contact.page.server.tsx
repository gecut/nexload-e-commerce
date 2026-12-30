import { Suspense } from "react";

import {
  channelDisplayText,
  ChannelIcon,
  ChannelLink,
  channelsFor,
  isDirectContactKind,
} from "@/modules/contact-channels";
import { getSiteChrome } from "@/modules/content/server";
import { Ltr, SectionHeader } from "@/shared/ui";

import { contactSubjectFromSearch } from "./_contact-subject.util";
import { ContactForm } from "./contact-form.comp.client";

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
  const { contactChannels } = await getSiteChrome();

  return (
    <div className="pb-section pt-header-clear">
      <div className="site-container gap-block grid items-start lg:grid-cols-[.75fr_1.25fr]">
        <div className="rounded-surface bg-accent text-accent-foreground focus-on-accent md:p-block grid gap-8 p-6 lg:sticky lg:top-header-sticky">
          {/* On the accent panel the header text inherits white; the line under the title stays white. */}
          <header className="grid gap-2">
            <h1 className="type-page-title text-balance">
              پیامتان مستقیم ثبت می‌شود
            </h1>
            <p className="type-body">
              پرسش درباره محصول، سفارش، پرداخت یا حساب کاربری را با جزئیات
              بنویسید. پیام شما در سامانه فروشگاه ذخیره می‌شود تا تیم پشتیبانی
              آن را پیگیری کند.
            </p>
          </header>
          <div className="type-body grid gap-3">
            {channelsFor(contactChannels, "contact-page").map(
              (channel) => (
                <ChannelLink
                  channel={channel}
                  className="rounded-soft duration-fast ease-standard inline-flex items-center gap-3 bg-white/15 p-4 font-semibold transition-colors pointer-fine:hover:bg-white/25"
                  key={channel.href}
                >
                  <ChannelIcon className="size-5" kind={channel.kind} />
                  <span>{channel.label}</span>
                  {isDirectContactKind(channel.kind) ? (
                    <Ltr>{channelDisplayText(channel)}</Ltr>
                  ) : null}
                </ChannelLink>
              ),
            )}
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
