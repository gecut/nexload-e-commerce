import { ArrowLeft as ArrowLeftIcon } from "@solar-icons/react-perf/category/arrows/Linear";
import { CheckCircle as CheckIcon } from "@solar-icons/react-perf/category/ui/Linear";
import Link from "next/link";

import { siteAssets } from "@/shared/config/site";
import { CmsRichText } from "@/shared/ui/cms-rich-text";
import { StaticImage as Image } from "@/shared/ui/static-image";

import { getContentPage } from "./content.server";

export async function AboutPage() {
  const cmsPage = await getContentPage("about-us");

  return (
    <div className="space-y-section pb-section pt-header-clear">
      <section className="site-container gap-block rounded-surface bg-surface text-surface-foreground grid items-center p-6 md:p-10 lg:grid-cols-[1.05fr_.95fr]">
        <div>
          <span className="bg-surface-secondary type-body text-accent rounded-full px-4 py-2 font-semibold">
            درباره کلاهت‌باکس
          </span>
          <h1 className="type-display mt-6 text-balance">
            انتخاب کلاه را ساده، شفاف و قابل اعتماد می‌کنیم
          </h1>
          <p className="type-body text-muted mt-5 max-w-2xl">
            کلاهت‌باکس یک فروشگاه تخصصی برای خرید کلاه است؛ با تمرکز روی اطلاعات
            روشن محصول، موجودی واقعی و قیمت تعدادی که پیش از ثبت سفارش قابل
            مشاهده است.
          </p>
          <div className="gap-inline mt-8 flex flex-wrap">
            <Link
              className="min-h-control-lg rounded-control bg-accent text-accent-foreground inline-flex items-center gap-2 px-5 font-semibold"
              href="/shop"
            >
              دیدن محصولات
              <ArrowLeftIcon className="size-5" />
            </Link>
            <Link
              className="min-h-control-lg rounded-control border-border inline-flex items-center border px-5 font-semibold"
              href="/contact"
            >
              گفت‌وگو با ما
            </Link>
          </div>
        </div>
        <div className="rounded-card relative min-h-96 overflow-hidden">
          <Image
            alt="فضای برند کلاهت‌باکس"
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

      {cmsPage ? (
        <section className="site-container border-t pt-12">
          <h2 className="type-page-title">{cmsPage.title}</h2>
          <div className="rich-text mt-6 max-w-4xl">
            <CmsRichText data={cmsPage.content} />
          </div>
        </section>
      ) : null}
    </div>
  );
}
