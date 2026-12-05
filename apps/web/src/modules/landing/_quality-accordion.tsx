"use client";

import { Accordion } from "@heroui/react";
import { Restart } from "@solar-icons/react-perf/category/arrows/Linear";
import { Leaf } from "@solar-icons/react-perf/category/nature/Linear";
import { ShieldCheck } from "@solar-icons/react-perf/category/security/Linear";
import { Wind } from "@solar-icons/react-perf/category/weather/Linear";

import { formatPaddedNumber } from "@/shared/lib/format";

interface QualitySpec {
  readonly id: string;
  readonly index: number;
  readonly title: string;
  readonly description: string;
  readonly detail: string;
  readonly icon: React.ComponentType<{ readonly className?: string }>;
}

const QUALITY_SPECS: readonly QualitySpec[] = [
  {
    id: "crown-structure",
    index: 1,
    title: "اسکلت چهار‌پنله تاج",
    description:
      "لایی دوبل با پرس حرارتی؛ مانع از نشست، چروک و دفرمه‌شدن اسکلت کلاه در استفاده طولانی‌مدت.",
    detail: "تضمین ثبات فرم در استفاده روزمره و طولانی",
    icon: ShieldCheck,
  },
  {
    id: "memory-brim",
    index: 2,
    title: "نقاب پلیمر حافظه‌دار",
    description:
      "هسته پلیمری نشکن با برگشت‌پذیری الاستیک؛ امکان تنظیم قوس بدون شکست یا ترک‌خوردگی مغزی نقاب.",
    detail: "مقاوم در برابر شکستگی و جذب رطوبت",
    icon: Restart,
  },
  {
    id: "cotton-sweatband",
    index: 3,
    title: "نوار عرق‌گیر کتان",
    description:
      "بافت دولایه از پنبه نرم؛ جذب سریع رطوبت پیشانی بدون سوزش، بوی نامطبوع و شوره.",
    detail: "سازگار با پوست‌های حساس و تنفس‌پذیر",
    icon: Leaf,
  },
  {
    id: "stitching-airflow",
    index: 4,
    title: "دوخت صنعتی و روزنه‌های هوا",
    description:
      "اتصالات تقویت‌شده با نخ پلی‌استر در کنار روزنه‌های گلدوزی‌شده برای ایجاد جریان پیوسته هوا.",
    detail: "بخیه‌های منظم و تهویه فعال سر",
    icon: Wind,
  },
] as const;

export function QualityAccordion() {
  return (
    <Accordion
      allowsMultipleExpanded={false}
      className="flex flex-col gap-2.5"
      defaultExpandedKeys={["crown-structure"]}
      hideSeparator
    >
      {QUALITY_SPECS.map((spec) => {
        const Icon = spec.icon;

        return (
          <Accordion.Item
            key={spec.id}
            className="border-border/70 bg-surface-secondary/40 hover:bg-surface-secondary/70 data-[expanded=true]:bg-surface-secondary/80 data-[expanded=true]:border-border rounded-card border transition-colors"
            id={spec.id}
          >
            <Accordion.Heading>
              <Accordion.Trigger className="flex w-full cursor-pointer items-center justify-between bg-transparent py-3 text-start">
                <div className="flex items-center gap-3">
                  <span className="text-muted font-mono type-label tabular-nums">
                    {formatPaddedNumber(spec.index)}
                  </span>
                  <Icon className="text-accent size-5 shrink-0" />
                  <span className="text-foreground type-body">
                    {spec.title}
                  </span>
                </div>

                <Accordion.Indicator className="text-muted ms-auto me-0 shrink-0 transition-transform duration-base" />
              </Accordion.Trigger>
            </Accordion.Heading>

            <Accordion.Panel>
              <Accordion.Body className="border-border/40 border-t pt-2.5 pb-3.5">
                <p className="text-muted type-caption text-pretty">
                  {spec.description}
                </p>
                <div className="text-muted mt-2 flex items-center gap-2 type-caption">
                  <span className="bg-accent size-1 rounded-full" />
                  <span>{spec.detail}</span>
                </div>
              </Accordion.Body>
            </Accordion.Panel>
          </Accordion.Item>
        );
      })}
    </Accordion>
  );
}
