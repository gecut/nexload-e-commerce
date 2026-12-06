import { ArrowLeft as ArrowLeftIcon } from "@solar-icons/react-perf/category/arrows/Linear";
import { CheckCircle as CheckIcon } from "@solar-icons/react-perf/category/ui/Linear";
import { connection } from "next/server";
import { Suspense } from "react";

import { BRAND_NAME } from "@/shared/config/labels";
import { siteAssets } from "@/shared/config/site";
import { logWebWarn } from "@/shared/lib/logging";
import { CmsRichText } from "@/shared/ui/cms-rich-text";
import { LinkButton } from "@/shared/ui/link-button";
import { PageHeader } from "@/shared/ui/page-header";
import { SectionHeader } from "@/shared/ui/section-header";
import { StaticImage as Image } from "@/shared/ui/static-image";

import { getContentPage } from "./content.server";

export function AboutPage() {
  return (
    <div className="space-y-section pb-section pt-header-clear">
      <section className="site-container gap-block rounded-surface bg-surface text-surface-foreground grid items-center p-6 md:p-10 lg:grid-cols-[1.05fr_.95fr]">
        <div>
          <PageHeader
            description={`${BRAND_NAME} یک فروشگاه تخصصی برای خرید کلاه است؛ با تمرکز روی اطلاعات روشن محصول، موجودی واقعی و قیمت تعدادی که پیش از ثبت سفارش قابل مشاهده است.`}
            eyebrow={`درباره ${BRAND_NAME}`}
            title="انتخاب کلاه را ساده، شفاف و قابل اعتماد می‌کنیم"
          />
          <div className="gap-inline mt-8 flex flex-wrap">
            <LinkButton href="/shop" size="lg">
              دیدن محصولات
              <ArrowLeftIcon className="size-5" />
            </LinkButton>
            <LinkButton href="/contact" size="lg" variant="secondary">
              گفت‌وگو با ما
            </LinkButton>
          </div>
        </div>
        <div className="rounded-card relative min-h-96 overflow-hidden">
          <Image
            alt={`فضای برند ${BRAND_NAME}`}
            className="object-cover"
            fill
            preload
            sizes="(max-width: 1023px) 100vw, 45vw"
            src={siteAssets.heroBackground}
          />
          <div className="from-surface/45 absolute inset-0 bg-gradient-to-t to-transparent" />
        </div>
      </section>

      <section className="site-container grid gap-5 md:grid-cols-3">
        {[
          [
            "اطلاعات قابل اتکا",
            "ویژگی، موجودی و قیمت از داده اصلی فروشگاه خوانده می‌شود.",
          ],
          [
            "تجربه یکپارچه",
            "سبد، نشانی، سفارش، پرداخت و پیگیری در یک حساب کاربری قرار دارد.",
          ],
          [
            "پاسخ‌گویی انسانی",
            "پیام‌های مشتریان و درخواست‌های همکاری مستقیم ثبت و پیگیری می‌شوند.",
          ],
        ].map(([title, description]) => (
          <article
            key={title}
            className="rounded-card bg-background shadow-raised border p-6"
          >
            <span className="rounded-control bg-accent/8 text-accent grid size-11 place-items-center">
              <CheckIcon className="size-6" />
            </span>
            <h2 className="type-section-title mt-5">{title}</h2>
            <p className="type-body text-muted mt-3">{description}</p>
          </article>
        ))}
      </section>

      <Suspense fallback={null}>
        <AboutCmsSection />
      </Suspense>
    </div>
  );
}

// The CMS is read at request time (`connection()`), so `next build` needs no reachable CMS and the
// static marketing shell holds no CMS copy; `"use cache"` in `getContentPage` still caches the read.
// The section is optional: a CMS failure is caught here, outside the cached reader (which still throws, so
// the failure is never cached), and the static part of the page stays.
async function readAboutCmsPage() {
  const startedAt = performance.now();

  try {
    return await getContentPage("about-us");
  } catch (error) {
    logWebWarn(
      {
        component: "content",
        durationMs: Math.round(performance.now() - startedAt),
        event: "content.about_section.failed",
      },
      error,
      "About page CMS section unavailable; rendering the static part only",
    );

    return null;
  }
}

async function AboutCmsSection() {
  await connection();
  const cmsPage = await readAboutCmsPage();

  if (!cmsPage) return null;

  return (
    <section className="site-container border-t pt-12">
      <SectionHeader title={cmsPage.title} />
      <div className="rich-text mt-6 max-w-4xl">
        <CmsRichText data={cmsPage.content} />
      </div>
    </section>
  );
}
