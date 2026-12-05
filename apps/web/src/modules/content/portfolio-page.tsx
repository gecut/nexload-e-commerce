import { ArrowLeft as ArrowLeftIcon } from "@solar-icons/react-perf/category/arrows/Linear";

import { BRAND_NAME } from "@/shared/config/labels";
import { portfolioImages } from "@/shared/config/site";
import { formatNumber } from "@/shared/lib/format";
import { LinkButton } from "@/shared/ui/link-button";
import { PageHeader } from "@/shared/ui/page-header";
import { SectionHeader } from "@/shared/ui/section-header";
import { StaticImage as Image } from "@/shared/ui/static-image";

export function PortfolioPage() {
  return (
    <div className="space-y-block pb-section pt-header-clear">
      <PageHeader
        className="site-container rounded-surface bg-surface py-section text-surface-foreground px-6 md:px-12"
        description={`این گالری بخشی از هویت تصویری ${BRAND_NAME} است. برای مشخصات، موجودی و خرید هر مدل، محصولات منتشرشده فروشگاه را ببینید.`}
        eyebrow="روایت تصویری"
        size="display"
        title="نمونه‌هایی از کلاه‌ها در قاب واقعی"
      />
      <section className="site-container columns-2 gap-4 md:columns-3 lg:columns-4">
        {portfolioImages.map((src, index) => (
          <figure
            key={src}
            className="rounded-card bg-overlay mb-4 break-inside-avoid overflow-hidden"
          >
            <Image
              alt={`نمونه کلاه ${formatNumber(index + 1)}`}
              className="duration-slow h-auto w-full grayscale transition hover:grayscale-0"
              height={index % 3 === 0 ? 900 : 600}
              sizes="(max-width: 767px) 50vw, 25vw"
              src={src}
              width={600}
            />
          </figure>
        ))}
      </section>
      <section className="site-container rounded-surface bg-accent text-accent-foreground px-6 py-10">
        <SectionHeader
          actions={
            <LinkButton href="/shop" size="lg" variant="secondary">
              ورود به فروشگاه
              <ArrowLeftIcon className="size-5" />
            </LinkButton>
          }
          align="center"
          description="گالری الهام‌بخش است؛ اطلاعات قطعی خرید همیشه در صفحه محصول قرار دارد."
          title="مدل مناسب خود را پیدا کنید"
          tone="inverse"
        />
      </section>
    </div>
  );
}
