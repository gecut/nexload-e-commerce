import { ArrowLeft } from "@solar-icons/react-perf/category/arrows/Linear";
import { connection } from "next/server";
import { Suspense } from "react";

import { BRAND_NAME, formatNumber, siteAssets } from "@/shared/lib";
import { logWebWarn } from "@/shared/lib/server";
import {
  CmsRichText,
  LinkButton,
  PageHeader,
  SectionHeader,
  StaticImage,
} from "@/shared/ui";

import { getContentPage } from "./cms-reads.service.server";

export function AboutPage() {
  return (
    <div className="space-y-section pb-section pt-header-clear">
      <section className="site-container gap-block grid items-center lg:grid-cols-[1.05fr_.95fr]">
        <div>
          <PageHeader
            description={`${BRAND_NAME} یک فروشگاه تخصصی برای خرید کلاه است؛ با تمرکز روی اطلاعات روشن محصول، موجودی واقعی و قیمت تعدادی که پیش از ثبت سفارش قابل مشاهده است.`}
            title="انتخاب کلاه را ساده، شفاف و قابل اعتماد می‌کنیم"
          />
          <div className="gap-inline mt-8 flex flex-wrap">
            <LinkButton href="/shop" size="lg">
              دیدن محصولات
              <ArrowLeft className="size-5" />
            </LinkButton>
            <LinkButton href="/contact" size="lg" variant="secondary">
              گفت‌وگو با ما
            </LinkButton>
          </div>
        </div>
        {/* The brand's own colour and real cutouts, as on the home hero: a flat accent panel. */}
        <div
          aria-hidden="true"
          className="rounded-surface bg-accent relative isolate min-h-80 overflow-hidden lg:min-h-96"
        >
          <StaticImage
            alt=""
            className="absolute inset-e-1/4 top-1/2 h-auto w-48 -translate-y-1/2 -rotate-12 lg:w-64"
            height={540}
            preload
            sizes="(min-width: 1024px) 256px, 192px"
            src={siteAssets.grayHat}
            width={540}
          />
          <StaticImage
            alt=""
            className="absolute inset-s-8 -bottom-4 h-auto w-32 rotate-12 lg:w-40"
            height={540}
            sizes="(min-width: 1024px) 160px, 128px"
            src={siteAssets.orangeHat}
            width={540}
          />
        </div>
      </section>

      {/* Three promises as text in open space: an accent numeral each, no boxes and no stock icon. */}
      <section
        aria-label="اصول ما"
        className="site-container gap-block grid md:grid-cols-3"
      >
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
        ].map(([title, description], index) => (
          <article key={title} className="grid content-start gap-3">
            <span
              aria-hidden="true"
              className="type-display text-accent tabular-nums"
            >
              {formatNumber(index + 1)}
            </span>
            <h2 className="type-section-title">{title}</h2>
            <p className="type-body text-muted">{description}</p>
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
    <section className="site-container pt-12">
      <SectionHeader title={cmsPage.title} />
      <div className="rich-text mt-6 max-w-4xl">
        <CmsRichText data={cmsPage.content} />
      </div>
    </section>
  );
}
