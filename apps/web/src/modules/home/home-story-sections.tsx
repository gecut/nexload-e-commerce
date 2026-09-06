import Image from "next/image";
import Link from "next/link";

import { HatScrollSequence } from "./hat-scroll-sequence";

import { brandLogos, siteAssets } from "@/shared/config/site";
import { ArrowLeftIcon } from "@/shared/ui/icons";

export function HomeStorySections() {
  return (
    <>
      <div className="site-container"><AboutSection /></div>
      <QualitySection />
      <div className="site-container"><BrandsSection /></div>
    </>
  );
}

function AboutSection() {
  return (
    <section className="mb-28 flex flex-col-reverse items-center gap-10 lg:flex-row lg:gap-14">
      <div className="flex-1">
        <Image alt="" aria-hidden height={42} src={siteAssets.star} width={38} />
        <h2 className="mt-5 text-2xl font-black leading-relaxed text-balance md:text-4xl">جایی برای انتخاب مطمئن کلاه، از یک عدد تا خرید تعداد بالا</h2>
        <p className="mt-5 text-sm leading-8 text-foreground/62 md:text-base">ما جزئیات محصول، موجودی و قیمت هر پله را کنار هم می‌گذاریم تا پیش از خرید بدانید دقیقاً چه چیزی و با چه مبلغی دریافت می‌کنید.</p>
        <Link className="mt-7 inline-flex items-center gap-2 font-black text-accent" href="/about-us">داستان کلاهت‌باکس<ArrowLeftIcon className="size-5" /></Link>
      </div>
      <div className="relative aspect-[4/3] w-full overflow-hidden rounded-3xl bg-overlay lg:w-1/2">
        <video aria-label="ویدیوی معرفی کلاهت‌باکس" className="h-full w-full object-cover" controls playsInline poster={siteAssets.aboutPoster} preload="metadata">
          <source src="https://stream.mux.com/maVbJv2GSYNRgS02kPXOOGdJMWGU1mkA019ZUjYE7VU7k" type="video/mp4" />
          مرورگر شما امکان پخش این ویدیو را ندارد.
        </video>
      </div>
    </section>
  );
}

function QualitySection() {
  return (
    <section className="mb-28 bg-background-secondary py-20">
      <div className="site-container grid items-start gap-8 lg:grid-cols-2 lg:gap-14">
        <HatScrollSequence />
        <div className="lg:sticky lg:top-32 lg:py-24">
          <h2 className="text-3xl font-black leading-relaxed text-balance md:text-5xl">جزئیاتی که کیفیت را می‌سازند</h2>
          <p className="mt-5 text-sm leading-8 text-foreground/62 md:text-base">انتخاب متریال، الگوی دقیق، دوخت تمیز و پرداخت جزئیات داخلی کنار هم محصولی می‌سازند که بهتر می‌ایستد و ماندگارتر است. تصاویر را با حرکت صفحه دنبال کنید.</p>
          <ul className="mt-7 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-2 xl:grid-cols-4">
            {["ساختار دقیق", "متریال مناسب", "دوخت حرفه‌ای", "جزئیات داخلی"].map((item) => <li key={item} className="rounded-full border border-accent/20 bg-accent/5 px-3 py-2 text-center text-xs font-black text-accent">{item}</li>)}
          </ul>
        </div>
      </div>
    </section>
  );
}

function BrandsSection() {
  const images = [...brandLogos, ...brandLogos];

  return (
    <section aria-label="برندهای همکار" className="mb-28 overflow-hidden py-3">
      <div className="brand-marquee flex w-max items-center gap-6" dir="ltr">
        {images.map((src, index) => <div key={`${src}-${index}`} aria-hidden={index >= brandLogos.length} className="flex h-20 w-44 shrink-0 items-center justify-center rounded-2xl border bg-background p-4"><Image alt={index < brandLogos.length ? "نشان برند همکار" : ""} className="max-h-12 w-auto object-contain grayscale transition hover:grayscale-0" height={64} src={src} width={176} /></div>)}
      </div>
    </section>
  );
}
