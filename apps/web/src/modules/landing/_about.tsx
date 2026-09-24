import { ArrowLeft as ArrowLeftIcon } from "@solar-icons/react-perf/category/arrows/Linear";
import Link from "next/link";

import { siteAssets } from "@/shared/config/site";

export function AboutSection() {
  return (
    <section className="site-container flex flex-col-reverse items-center gap-10 py-12 md:py-16 lg:flex-row lg:gap-14 lg:py-20">
      <div className="flex-1">
        <h2 className="text-2xl leading-relaxed font-black text-balance md:text-4xl">
          جایی برای انتخاب مطمئن کلاه، از یک عدد تا خرید تعداد بالا
        </h2>
        <p className="text-foreground/62 mt-5 text-sm leading-8 md:text-base">
          ما جزئیات محصول، موجودی و قیمت هر پله را کنار هم می‌گذاریم تا پیش از
          خرید بدانید دقیقاً چه چیزی و با چه مبلغی دریافت می‌کنید.
        </p>
        <Link
          className="text-accent mt-7 inline-flex items-center gap-2 font-black"
          href="/about-us"
        >
          داستان کلاهت‌باکس
          <ArrowLeftIcon className="size-5" />
        </Link>
      </div>

      <div className="bg-overlay relative aspect-4/3 w-full overflow-hidden rounded-3xl lg:w-1/3">
        <video
          aria-label="ویدیوی معرفی کلاهت‌باکس"
          className="h-full w-full object-cover"
          controls
          playsInline
          poster={siteAssets.aboutPoster}
          preload="metadata"
        >
          <source
            src="https://stream.mux.com/maVbJv2GSYNRgS02kPXOOGdJMWGU1mkA019ZUjYE7VU7k"
            type="video/mp4"
          />
          مرورگر شما امکان پخش این ویدیو را ندارد.
        </video>
      </div>
    </section>
  );
}
