import { ArrowLeft } from "@solar-icons/react-perf/category/arrows/Linear";

import { BRAND_NAME, formatNumber, portfolioImages } from "@/shared/lib";
import {
  LinkButton,
  PageHeader,
  SectionHeader,
  StaticImage,
} from "@/shared/ui";

export function PortfolioPage() {
  return (
    <div className="space-y-block pb-section pt-header-clear">
      <PageHeader
        className="site-container"
        description={`این گالری بخشی از هویت تصویری ${BRAND_NAME} است. برای مشخصات، موجودی و خرید هر مدل، محصولات منتشرشده فروشگاه را ببینید.`}
        title="نمونه‌هایی از کلاه‌ها در قاب واقعی"
      />
      <section className="site-container columns-2 gap-4 md:columns-3 lg:columns-4">
        {portfolioImages.map((src, index) => (
          <figure
            key={src}
            className="rounded-card bg-surface-secondary mb-4 break-inside-avoid overflow-hidden"
          >
            <StaticImage
              alt={`نمونه کلاه ${formatNumber(index + 1)}`}
              className="h-auto w-full"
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
              <ArrowLeft className="size-5" />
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
