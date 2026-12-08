import { ArrowLeft } from "@solar-icons/react-perf/category/arrows/Linear";
import Link from "next/link";

import { BRAND_NAME, siteAssets } from "@/shared/lib";
import { SectionHeader } from "@/shared/ui";

export function AboutSection() {
  return (
    <section
      className="site-container gap-block py-section scroll-mt-header flex flex-col-reverse items-center lg:flex-row"
      id="about"
    >
      <div className="flex-1">
        <SectionHeader
          description="ما جزئیات محصول، موجودی و قیمت هر پله را کنار هم می‌گذاریم تا پیش از خرید بدانید دقیقاً چه چیزی و با چه مبلغی دریافت می‌کنید."
          title="جایی برای انتخاب مطمئن کلاه، از یک عدد تا خرید تعداد بالا"
        />
        <Link
          className="text-accent min-h-control-sm mt-7 inline-flex items-center gap-2 font-semibold"
          href="/about-us"
        >
          داستان {BRAND_NAME}
          <ArrowLeft className="size-5" />
        </Link>
      </div>

      <div className="bg-overlay rounded-surface relative aspect-4/3 w-full overflow-hidden lg:w-1/3">
        <video
          aria-label={`ویدیوی معرفی ${BRAND_NAME}`}
          className="h-full w-full object-cover"
          controls
          playsInline
          poster={siteAssets.aboutPoster}
          preload="none"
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
