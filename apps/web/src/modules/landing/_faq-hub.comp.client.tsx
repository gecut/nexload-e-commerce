"use client";

import { Accordion, Button, cn } from "@heroui/react";
import { ArrowLeft } from "@solar-icons/react-perf/category/arrows/Linear";
import { Phone } from "@solar-icons/react-perf/category/call/Linear";
import { ChatRoundDots } from "@solar-icons/react-perf/category/messages/Linear";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";

import { BRAND_NAME, formatPaddedNumber } from "@/shared/lib";
import { CmsRichText, Ltr, SectionHeader } from "@/shared/ui";

import type { LandingData } from "./_data.types";

import { FaqCategoryFilter } from "./_faq-category-filter.comp.client";

type FaqCategory = {
  id: string;
  label: string;
};

const FAQ_CATEGORIES: readonly FaqCategory[] = [
  { id: "all", label: "همه پرسش‌ها" },
  { id: "shipping", label: "ارسال و تحویل" },
  { id: "orders", label: "ثبت و پیگیری" },
  { id: "pricing", label: "قیمت و خرید تعدادی" },
  { id: "general", label: "عمومی" },
] as const;

export type FaqHubProps = {
  faqs: LandingData["faqs"];
  supportEmail?: string | null;
  supportPhone?: string | null;
};

type SupportCardProps = {
  className?: string;
  supportEmail?: string | null;
  supportPhone?: string | null;
};

function SupportCard({
  className = "",
  supportEmail,
  supportPhone,
}: SupportCardProps) {
  const router = useRouter();

  return (
    // Spacing, not a hairline, sets the support block apart (spec §1.3).
    <div className={cn("pt-6", className)}>
      <div className="flex items-start gap-3">
        <ChatRoundDots className="text-accent mt-1 size-5 shrink-0" />
        <div className="min-w-0">
          <h3 className="text-foreground type-body font-semibold">
            پاسخ سؤالتان را پیدا نکردید؟
          </h3>
          <p className="text-muted type-body mt-1">
            پشتیبانی در انتخاب مدل و خرید راهنمایی‌تان می‌کند.
          </p>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2.5">
        <Button
          className="type-label gap-2"
          onPress={() => router.push("/contact")}
          size="sm"
          variant="primary"
        >
          ارتباط با پشتیبانی
          <ArrowLeft className="size-4" />
        </Button>
        {supportPhone ? (
          <Button
            className="type-label gap-1.5"
            dir="ltr"
            onPress={() => {
              window.location.href = `tel:${supportPhone}`;
            }}
            size="sm"
            variant="outline"
          >
            <Phone className="text-muted size-3.5" />
            <Ltr>{supportPhone}</Ltr>
          </Button>
        ) : supportEmail ? (
          <Button
            className="type-label gap-1.5"
            dir="ltr"
            onPress={() => {
              window.location.href = `mailto:${supportEmail}`;
            }}
            size="sm"
            variant="outline"
          >
            <span>{supportEmail}</span>
          </Button>
        ) : null}
      </div>
    </div>
  );
}

export function FaqHub({ faqs, supportEmail, supportPhone }: FaqHubProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>("all");

  const availableCategories = useMemo(() => {
    return FAQ_CATEGORIES.filter((cat) => {
      if (cat.id === "all") return true;

      return faqs.some((faq) => faq.category === cat.id);
    });
  }, [faqs]);

  const filteredFaqs = useMemo(() => {
    if (selectedCategory === "all") return faqs;
    const matches = faqs.filter((faq) => faq.category === selectedCategory);

    return matches.length > 0 ? matches : faqs;
  }, [faqs, selectedCategory]);

  return (
    <div className="gap-block grid grid-cols-1 lg:grid-cols-12">
      <div className="flex flex-col gap-6 lg:sticky lg:top-28 lg:col-span-5 lg:self-start">
        <SectionHeader
          description={`پاسخ به متداول‌ترین سوالات درباره نحوه سفارش، ارسال، اصالت کالا و خرید تعدادی در ${BRAND_NAME}.`}
          id="faq-heading"
          title="پرسش‌های پرتکرار"
        />

        {availableCategories.length > 1 ? (
          <FaqCategoryFilter
            categories={availableCategories}
            onChange={setSelectedCategory}
            value={selectedCategory}
          />
        ) : null}

        <SupportCard
          className="hidden lg:block"
          supportEmail={supportEmail}
          supportPhone={supportPhone}
        />
      </div>

      <div className="flex flex-col lg:col-span-7">
        <Accordion
          allowsMultipleExpanded={false}
          // Flat: the questions stand in space; spacing, not hairlines, separates them.
          className="flex flex-col gap-1"
          hideSeparator
        >
          {filteredFaqs.map((faq, index) => {
            const formattedIndex = formatPaddedNumber(index + 1, 2);

            return (
              <Accordion.Item key={String(faq.id)} id={String(faq.id)}>
                <Accordion.Heading>
                  <Accordion.Trigger className="rounded-soft type-body flex w-full cursor-pointer items-center justify-between gap-4 py-4 text-start font-semibold">
                    <div className="flex items-center gap-3">
                      <span className="text-muted type-label tabular-nums">
                        {formattedIndex}
                      </span>
                      <span className="text-foreground">{faq.question}</span>
                    </div>

                    <Accordion.Indicator className="text-muted duration-base ms-auto me-0 shrink-0 transition-transform" />
                  </Accordion.Trigger>
                </Accordion.Heading>
                <Accordion.Panel>
                  <Accordion.Body className="pt-0 pb-5">
                    <div className="rich-text type-body">
                      <CmsRichText data={faq.answer} />
                    </div>
                  </Accordion.Body>
                </Accordion.Panel>
              </Accordion.Item>
            );
          })}
        </Accordion>

        <SupportCard
          className="mt-8 block lg:hidden"
          supportEmail={supportEmail}
          supportPhone={supportPhone}
        />
      </div>
    </div>
  );
}
