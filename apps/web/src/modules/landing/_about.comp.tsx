import { BookBookmark } from "@solar-icons/react-perf/category/school/Linear";
import Link from "next/link";

import { BRAND_NAME, siteAssets } from "@/shared/lib";
import { SectionHeader, StaticImage } from "@/shared/ui";

/** The story of the shop beside one square picture (`siteAssets.about`). */
export function AboutSection() {
  return (
    <section
      className="site-container gap-block py-section scroll-mt-header flex flex-col-reverse items-center lg:flex-row"
      id="about"
    >
      <div className="flex-1">
        <SectionHeader
          description={`${BRAND_NAME} را ساختیم تا خرید ساده و بی‌دغدغه باشد. برای هر کالا، جزئیات، موجودی واقعی و قیمت را کنار هم می‌بینید؛ چه یک عدد برای خودتان بخواهید و چه تعداد بیشتر. این‌طوری پیش از خرید دقیقاً می‌دانید چه چیزی، با چه کیفیتی و با چه مبلغی به دستتان می‌رسد.`}
          size="large"
          title="جایی برای انتخاب مطمئن، از دیدن کالا تا رسیدن آن"
        />
        {/* Soft brand button: accent at 5% behind accent text, a step deeper on hover. */}
        <Link
          className="bg-accent/5 text-accent pointer-fine:hover:bg-accent/10 min-h-control rounded-soft focus-visible:outline-accent duration-fast ease-standard mt-7 inline-flex items-center gap-2 px-5 font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2"
          href="/about-us"
        >
          <BookBookmark className="size-5" />
          داستان {BRAND_NAME}
        </Link>
      </div>

      <div className="w-full max-w-sm lg:w-4/12 lg:max-w-md">
        <StaticImage
          alt=""
          className="h-auto w-full"
          height={1080}
          sizes="(min-width: 1024px) 33vw, 24rem"
          src={siteAssets.about}
          width={1080}
        />
      </div>
    </section>
  );
}
