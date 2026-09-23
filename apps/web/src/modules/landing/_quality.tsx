import { CheckCircle } from "@solar-icons/react-perf/category/ui/Linear";

import { HatScrollSequence } from "./_hat-scroll-sequence";
import { QualityAccordion } from "./_quality-accordion";

export function QualitySection() {
  return (
    <section className="bg-surface border-border relative border-y py-16 shadow-2xl/5 md:py-24">
      <div
        aria-hidden="true"
        className="text-accent absolute inset-0 z-0 bg-[linear-gradient(to_right,currentColor_1px,transparent_1px),linear-gradient(to_bottom,currentColor_1px,transparent_1px)] bg-size-[2rem_2rem]"
      />
      <div
        aria-hidden="true"
        className="text-accent to-surface/99 from-surface/90 absolute inset-0 z-10 bg-linear-60 to-80%"
      />

      <div className="site-container relative z-20 flex flex-col items-center gap-10 md:flex-row lg:gap-14">
        {/* Right side in RTL: 360-degree interactive scroll animation (preserved untouched) */}
        <div className="w-full max-w-md flex-1">
          <HatScrollSequence />
        </div>

        {/* Left side in RTL */}
        <div className="w-full flex-1">
          <div className="flex items-center gap-2">
            <span className="bg-accent size-1.5 rounded-full" />
            <span className="text-accent text-xs font-medium tracking-wide">
              استانداردهای مهندسی ساخت کلاهت‌باکس
            </span>
          </div>

          <h2 className="text-foreground mt-2.5 text-xl leading-tight font-bold text-balance sm:text-2xl lg:text-3xl">
            مهندسی کیفیت و ایستایی فرم
          </h2>

          <p className="text-muted mt-2.5 max-w-lg text-sm leading-relaxed text-pretty">
            چهار معیار ساختاری که تفاوت یک کلاه استاندارد با محصولی بادوام را
            رقم می‌زنند؛ از دقت الگو تا الیاف طبیعی و تنفس‌پذیر.
          </p>

          <div className="mt-6">
            <QualityAccordion />
          </div>

          <div className="border-border/60 text-muted mt-6 flex items-center gap-2 border-t pt-4 text-xs font-medium">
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
