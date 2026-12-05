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
      <section className="site-container grid items-center gap-block rounded-surface bg-surface p-6 text-surface-foreground md:p-10 lg:grid-cols-[1.05fr_.95fr]">
        <div><span className="rounded-full bg-surface-secondary px-4 py-2 type-body font-semibold text-accent">درباره کلاهت‌باکس</span><h1 className="mt-6 type-display text-balance">انتخاب کلاه را ساده، شفاف و قابل اعتماد می‌کنیم</h1><p className="mt-5 max-w-2xl type-body text-muted">کلاهت‌باکس یک فروشگاه تخصصی برای خرید کلاه است؛ با تمرکز روی اطلاعات روشن محصول، موجودی واقعی و قیمت تعدادی که پیش از ثبت سفارش قابل مشاهده است.</p><div className="mt-8 flex flex-wrap gap-inline"><Link className="inline-flex min-h-control-lg items-center gap-2 rounded-control bg-accent px-5 font-semibold text-accent-foreground" href="/shop">دیدن محصولات<ArrowLeftIcon className="size-5" /></Link><Link className="inline-flex min-h-control-lg items-center rounded-control border border-border px-5 font-semibold" href="/contact">گفت‌وگو با ما</Link></div></div>
        <div className="relative min-h-96 overflow-hidden rounded-card"><Image alt="فضای برند کلاهت‌باکس" className="object-cover" fill preload sizes="(max-width: 1023px) 100vw, 45vw" src={siteAssets.heroBackground} /><div className="absolute inset-0 bg-gradient-to-t from-surface/45 to-transparent" /></div>
      </section>

      <section className="site-container grid gap-5 md:grid-cols-3">
        {[
          ["اطلاعات قابل اتکا", "ویژگی، موجودی و قیمت از داده اصلی فروشگاه خوانده می‌شود."],
          ["تجربه یکپارچه", "سبد، نشانی، سفارش، پرداخت و پیگیری در یک حساب کاربری قرار دارد."],
          ["پاسخ‌گویی انسانی", "پیام‌های مشتریان و درخواست‌های همکاری مستقیم ثبت و پیگیری می‌شوند."],
        ].map(([title, description]) => <article key={title} className="rounded-card border bg-background p-6 shadow-raised"><span className="grid size-11 place-items-center rounded-control bg-accent/8 text-accent"><CheckIcon className="size-6" /></span><h2 className="mt-5 type-section-title">{title}</h2><p className="mt-3 type-body text-muted">{description}</p></article>)}
      </section>

      {cmsPage ? <section className="site-container border-t pt-12"><h2 className="type-page-title">{cmsPage.title}</h2><div className="rich-text mt-6 max-w-4xl"><CmsRichText data={cmsPage.content} /></div></section> : null}
    </div>
  );
}
