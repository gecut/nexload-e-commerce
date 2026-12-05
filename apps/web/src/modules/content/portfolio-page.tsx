import { ArrowLeft as ArrowLeftIcon } from "@solar-icons/react-perf/category/arrows/Linear";
import Link from "next/link";

import { portfolioImages } from "@/shared/config/site";
import { formatNumber } from "@/shared/lib/format";
import { StaticImage as Image } from "@/shared/ui/static-image";

export function PortfolioPage() {
  return (
    <div className="space-y-block pb-section pt-header-clear">
      <header className="site-container rounded-surface bg-surface px-6 py-section text-surface-foreground md:px-12"><span className="type-body font-semibold text-accent">روایت تصویری</span><h1 className="mt-3 max-w-4xl type-display text-balance">نمونه‌هایی از کلاه‌ها در قاب واقعی</h1><p className="mt-5 max-w-2xl type-body text-muted">این گالری بخشی از هویت تصویری کلاهت‌باکس است. برای مشخصات، موجودی و خرید هر مدل، محصولات منتشرشده فروشگاه را ببینید.</p></header>
      <section className="site-container columns-2 gap-4 md:columns-3 lg:columns-4">
        {portfolioImages.map((src, index) => <figure key={src} className="mb-4 break-inside-avoid overflow-hidden rounded-card bg-overlay"><Image alt={`نمونه کلاه ${formatNumber(index + 1)}`} className="h-auto w-full grayscale transition duration-slow hover:grayscale-0" height={index % 3 === 0 ? 900 : 600} sizes="(max-width: 767px) 50vw, 25vw" src={src} width={600} /></figure>)}
      </section>
      <div className="site-container flex flex-col items-center rounded-surface bg-accent px-6 py-10 text-center text-accent-foreground"><h2 className="type-page-title">مدل مناسب خود را پیدا کنید</h2><p className="mt-3 max-w-xl type-body text-accent-foreground">گالری الهام‌بخش است؛ اطلاعات قطعی خرید همیشه در صفحه محصول قرار دارد.</p><Link className="mt-6 inline-flex min-h-control-lg items-center gap-2 rounded-control bg-background px-6 font-semibold text-accent" href="/shop">ورود به فروشگاه<ArrowLeftIcon className="size-5" /></Link></div>
    </div>
  );
}
