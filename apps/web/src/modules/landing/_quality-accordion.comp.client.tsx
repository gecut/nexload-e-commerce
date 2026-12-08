"use client";

import { Accordion } from "@heroui/react";
import { Restart } from "@solar-icons/react-perf/category/arrows/Linear";
import { Leaf } from "@solar-icons/react-perf/category/nature/Linear";
import { ShieldCheck } from "@solar-icons/react-perf/category/security/Linear";
import { Wind } from "@solar-icons/react-perf/category/weather/Linear";

import { formatPaddedNumber } from "@/shared/lib";

interface QualitySpec {
  readonly id: string;
  readonly index: number;
  readonly title: string;
  readonly description: string;
  readonly detail: string;
  readonly icon: React.ComponentType<{ readonly className?: string }>;
}

// A buyer's checklist, not product claims: every line is something the visitor can check on any cap.
const QUALITY_SPECS: readonly QualitySpec[] = [
  {
    id: "crown-structure",
    index: 1,
    title: "تاج",
    description:
      "پنل‌ها قرینه باشند و درزها روی هم بیفتند. تاج را آرام فشار دهید؛ تاج خوب فرمش را برمی‌گرداند.",
    detail: "درز وسط تاج را با دو طرفش مقایسه کنید.",
    icon: ShieldCheck,
  },
  {
    id: "memory-brim",
    index: 2,
    title: "نقاب",
    description:
      "لبهٔ نقاب را کمی خم کنید و رها کنید. نقاب خوب بدون ترک یا خط تا به حالت اول برمی‌گردد.",
    detail: "دوخت دور نقاب باید یکنواخت و هم‌فاصله باشد.",
    icon: Restart,
  },
  {
    id: "cotton-sweatband",
    index: 3,
    title: "نوار داخلی",
    description:
      "نواری که روی پیشانی می‌نشیند نرم باشد و درز زبر نداشته باشد؛ این بخش بیشترین تماس را با پوست دارد.",
    detail: "جنس نوار هر مدل در صفحهٔ همان محصول آمده است.",
    icon: Leaf,
  },
  {
    id: "stitching-airflow",
    index: 4,
    title: "دوخت و روزنه‌ها",
    description:
      "خط دوخت صاف و بدون نخ اضافه باشد و دور روزنه‌های هوا دوخته شده باشد تا با شستن باز نشود.",
    detail: "برای خرید تعدادی، پیش از سفارش نمونه بخواهید.",
    icon: Wind,
  },
] as const;

export function QualityAccordion() {
  return (
    <Accordion
      allowsMultipleExpanded={false}
      // Flat: the items stand in space; spacing, not hairlines, separates them.
      className="flex flex-col gap-1"
      defaultExpandedKeys={["crown-structure"]}
      hideSeparator
    >
      {QUALITY_SPECS.map((spec) => {
        const Icon = spec.icon;

        return (
          <Accordion.Item key={spec.id} id={spec.id}>
            <Accordion.Heading>
              <Accordion.Trigger className="flex w-full cursor-pointer items-center justify-between bg-transparent py-4 text-start">
                <div className="flex items-center gap-3">
                  <span className="text-muted type-label font-mono tabular-nums">
                    {formatPaddedNumber(spec.index)}
                  </span>
                  <Icon className="text-accent size-5 shrink-0" />
                  <span className="text-foreground type-body font-semibold">
                    {spec.title}
                  </span>
                </div>

                <Accordion.Indicator className="text-muted duration-base ms-auto me-0 shrink-0 transition-transform" />
              </Accordion.Trigger>
            </Accordion.Heading>

            <Accordion.Panel>
              <Accordion.Body className="pt-0 pb-4">
                <p className="text-muted type-caption text-pretty">
                  {spec.description}
                </p>
                <div className="text-muted type-caption mt-2 flex items-center gap-2">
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
