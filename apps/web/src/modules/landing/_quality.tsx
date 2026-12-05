import { CheckCircle } from "@solar-icons/react-perf/category/ui/Linear";

import { BRAND_NAME } from "@/shared/config/labels";
import { SectionHeader } from "@/shared/ui/section-header";

import { HatScrollSequence } from "./_hat-scroll-sequence";
import { QualityAccordion } from "./_quality-accordion";

export function QualitySection() {
  return (
    <section className="bg-surface border-border py-section shadow-surface relative isolate border-y">
      <div
        aria-hidden="true"
        className="text-accent absolute inset-0 z-0 bg-[linear-gradient(to_right,currentColor_1px,transparent_1px),linear-gradient(to_bottom,currentColor_1px,transparent_1px)] bg-size-[2rem_2rem]"
      />
      <div
        aria-hidden="true"
        className="text-accent to-surface/99 from-surface/90 absolute inset-0 z-0 bg-linear-60 to-80%"
      />

      <div className="site-container gap-block relative z-10 flex flex-col items-center md:flex-row">
        {/* Right side in RTL: 360-degree interactive scroll animation (preserved untouched) */}
        <div className="w-full max-w-md flex-1">
          <HatScrollSequence />
        </div>

        {/* Left side in RTL */}
        <div className="w-full flex-1">
          <SectionHeader
            description="چهار معیار ساختاری که تفاوت یک کلاه استاندارد با محصولی بادوام را رقم می‌زنند؛ از دقت الگو تا الیاف طبیعی و تنفس‌پذیر."
            eyebrow={`استانداردهای مهندسی ساخت ${BRAND_NAME}`}
            title="مهندسی کیفیت و ایستایی فرم"
          />

          <div className="mt-6">
            <QualityAccordion />
          </div>

          <div className="border-border/60 text-muted type-label mt-6 flex items-center gap-2 border-t pt-4">
            <CheckCircle className="text-accent size-4 shrink-0" />
            <span>
              تضمین ثبات رنگ، بازگشت الاستیک نقاب و حفظ فرم تاج کلاه در استفاده
              مداوم
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
