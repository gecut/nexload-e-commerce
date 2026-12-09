import { BookBookmark } from "@solar-icons/react-perf/category/school/Linear";
import Link from "next/link";

import { BRAND_NAME } from "@/shared/lib";
import { SectionHeader } from "@/shared/ui";

import { HatScrollSequence } from "./_hat-scroll-sequence.comp.client";

// The story text beside the turning hat (owner decision 2026-12-08: the about and quality
// sections are one section; the hat moved here from the quality section, out of its box).
export function AboutSection() {
  return (
    <section
      className="site-container gap-block py-section scroll-mt-header flex flex-col-reverse items-center lg:flex-row"
      id="about"
    >
      <div className="flex-1">
        <SectionHeader
          description={`${BRAND_NAME} را ساختیم تا خرید کلاه ساده و بی‌دغدغه باشد. برای هر مدل، جزئیات، موجودی واقعی و قیمت هر پلهٔ تعداد را کنار هم می‌بینید؛ چه یک کلاه برای خودتان بخواهید و چه چند صد عدد برای تیم، رویداد یا مجموعه‌تان. این‌طوری پیش از خرید دقیقاً می‌دانید چه چیزی، با چه کیفیتی و با چه مبلغی به دستتان می‌رسد.`}
          size="large"
          title="جایی برای انتخاب مطمئن کلاه، از یک عدد تا خرید تعداد بالا"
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

      <div className="w-full max-w-md lg:w-5/12 lg:max-w-none">
        <HatScrollSequence />
      </div>
    </section>
  );
}
