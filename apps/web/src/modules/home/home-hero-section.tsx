import Image from "next/image";
import Link from "next/link";

import { siteAssets } from "@/shared/config/site";
import { ArrowLeftIcon } from "@/shared/ui/icons";

export function HomeHeroSection() {
  return (
    <section className="relative isolate mb-24 min-h-[100dvh] overflow-hidden rounded-b-[2rem] bg-brand-ink text-background md:min-h-[46rem]">
      <Image alt="" aria-hidden className="pointer-events-none absolute inset-0 -z-10 object-cover opacity-15" fill sizes="100vw" src={siteAssets.heroBackground} />
      <div className="site-container relative flex min-h-[100dvh] flex-col items-center justify-center gap-3 pb-10 pt-28 md:min-h-[46rem] md:flex-row md:gap-10 md:py-24">
        <div className="order-1 flex w-full flex-col items-center text-center md:w-[53%] md:items-start md:text-start">
          <span className="rounded-full border border-background/15 bg-background/8 px-4 py-2 text-xs font-black text-accent-on-brand">فروشگاه تخصصی کلاه</span>
          <div className="relative mt-4">
            <h1 className="text-balance text-[2rem] font-black leading-[1.5] tracking-[-0.035em] sm:text-[2.7rem] md:text-[3.1rem] md:leading-[1.38] lg:text-[3.6rem]">
              مدل مناسب را پیدا کن؛<br />تکی یا تعدادی، با قیمت روشن.
            </h1>
            <Image alt="" aria-hidden className="mx-auto mt-2 w-44 md:ms-8" height={19} src={siteAssets.outlineWave} width={226} />
          </div>
          <p className="mt-6 max-w-lg text-sm leading-8 text-background/70 sm:text-base">موجودی واقعی و قیمت هر پله را ببین، انتخاب کن و سفارش را آنلاین پیگیری کن.</p>
          <div className="mt-8 flex flex-wrap justify-center gap-3 md:justify-start">
            <Link className="inline-flex min-h-14 items-center gap-2 rounded-xl bg-accent px-6 font-black text-background shadow-action transition-transform motion-safe:hover:-translate-y-0.5" href="/shop">مشاهده فروشگاه<ArrowLeftIcon className="size-5" /></Link>
            <Link className="inline-flex min-h-14 items-center rounded-xl border border-background/20 px-6 font-black hover:bg-background/8" href="/about-us">آشنایی با ما</Link>
          </div>
        </div>

        <div className="order-2 relative h-[230px] w-full max-w-[360px] shrink-0 md:h-[480px] md:w-[47%] md:max-w-[520px]">
          <div className="absolute bottom-0 left-1/2 h-44 w-44 -translate-x-1/2 rotate-6 rounded-3xl border border-background/12 bg-accent/75 sm:h-52 sm:w-52 md:bottom-3 md:h-96 md:w-[340px]" />
          <Image alt="مدل کلاه کلاهت‌باکس" className="absolute bottom-0 left-1/2 z-10 h-auto w-[210px] -translate-x-1/2 sm:w-[245px] md:bottom-3 md:w-[415px]" height={513} priority src={siteAssets.heroPerson} width={462} />
          <Image alt="کلاه طوسی" className="absolute start-2 top-4 z-20 w-24 -rotate-[16deg] drop-shadow-[0_12px_14px_rgb(0_0_0_/_0.25)] sm:w-28 md:start-[-3%] md:top-8 md:w-48" height={540} src={siteAssets.grayHat} width={540} />
          <Image alt="کلاه نارنجی" className="absolute bottom-4 end-1 z-20 w-28 rotate-[13deg] drop-shadow-[0_12px_14px_rgb(0_0_0_/_0.25)] sm:w-32 md:bottom-12 md:end-[-5%] md:w-56" height={500} src={siteAssets.orangeHat} width={500} />
        </div>
      </div>
    </section>
  );
}
