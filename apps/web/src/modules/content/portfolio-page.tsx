import { ArrowLeft as ArrowLeftIcon } from "@solar-icons/react-perf/category/arrows/Linear";
import Link from "next/link";

import { portfolioImages } from "@/shared/config/site";
import { formatNumber } from "@/shared/lib/format";
import { StaticImage as Image } from "@/shared/ui/static-image";

export function PortfolioPage() {
  return (
    <div className="pb-20 pt-28 md:pt-32">
      <header className="site-container rounded-3xl bg-surface px-6 py-12 text-surface-foreground md:px-12 md:py-16"><span className="text-sm font-black text-accent">روایت تصویری</span><h1 className="mt-3 max-w-4xl text-3xl font-black leading-[1.55] text-balance md:text-6xl">نمونه‌هایی از کلاه‌ها در قاب واقعی</h1><p className="mt-5 max-w-2xl text-sm leading-8 text-muted md:text-base">این گالری بخشی از هویت تصویری کلاهت‌باکس است. برای مشخصات، موجودی و خرید هر مدل، محصولات منتشرشده فروشگاه را ببینید.</p></header>
      <section className="site-container mt-10 columns-2 gap-4 md:columns-3 lg:columns-4">
        {portfolioImages.map((src, index) => <figure key={src} className="mb-4 break-inside-avoid overflow-hidden rounded-2xl bg-overlay"><Image alt={`نمونه کلاه ${formatNumber(index + 1)}`} className="h-auto w-full grayscale transition duration-500 hover:grayscale-0" height={index % 3 === 0 ? 900 : 600} sizes="(max-width: 767px) 50vw, 25vw" src={src} width={600} /></figure>)}
      </section>
      <div className="site-container mt-12 flex flex-col items-center rounded-3xl bg-accent px-6 py-10 text-center text-accent-foreground"><h2 className="text-2xl font-black md:text-4xl">مدل مناسب خود را پیدا کنید</h2><p className="mt-3 max-w-xl text-sm leading-7 text-accent-foreground/80">گالری الهام‌بخش است؛ اطلاعات قطعی خرید همیشه در صفحه محصول قرار دارد.</p><Link className="mt-6 inline-flex min-h-13 items-center gap-2 rounded-xl bg-background px-6 font-black text-accent" href="/shop">ورود به فروشگاه<ArrowLeftIcon className="size-5" /></Link></div>
    </div>
  );
}
