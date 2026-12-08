import { CheckCircle } from "@solar-icons/react-perf/category/ui/Linear";

import { BRAND_NAME } from "@/shared/lib";
import { SectionHeader } from "@/shared/ui";

import { HatScrollSequence } from "./_hat-scroll-sequence.comp.client";
import { QualityAccordion } from "./_quality-accordion.comp.client";

export function QualitySection() {
  return (
    // Flat: the section stands on the white page, with no edge lines and no checker-grid pattern (spec §1.3).
    <section className="bg-surface py-section">
      <div className="site-container gap-block flex flex-col items-center md:flex-row">
        {/* Inline start in RTL: the 360-degree scroll sequence. */}
        <div className="w-full max-w-md flex-1">
          <HatScrollSequence />
        </div>

        <div className="w-full flex-1">
          <SectionHeader
            description="چهار جای کلاه را پیش از خرید نگاه کنید؛ برای هر کدام یک آزمون ساده آمده است."
            title="کلاه خوب را از کجا بشناسیم؟"
          />

          <div className="mt-6">
            <QualityAccordion />
          </div>

          <p className="text-muted type-caption mt-4 flex items-center gap-2">
            <CheckCircle className="text-accent size-4 shrink-0" />
            <span>
              {`سؤالی دربارهٔ یک مدل دارید؟ پشتیبانی ${BRAND_NAME} پیش از خرید پاسخ می‌دهد.`}
            </span>
          </p>
        </div>
      </div>
    </section>
  );
}
