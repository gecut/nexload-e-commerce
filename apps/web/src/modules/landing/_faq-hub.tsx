"use client";

import { Accordion, Button, Card, cn } from "@heroui/react";
import { ArrowLeft } from "@solar-icons/react-perf/category/arrows/Linear";
import { Phone } from "@solar-icons/react-perf/category/call/Linear";
import { ChatRoundDots } from "@solar-icons/react-perf/category/messages/Linear";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";

import { CmsRichText } from "@/shared/ui/cms-rich-text";

import type { LandingData } from "./_types";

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
    <Card className={cn("p-4 md:p-6", className)} variant="secondary">
      <Card.Header className="flex flex-row items-start gap-3.5 p-0">
        <div className="bg-accent/10 text-accent flex size-10 shrink-0 items-center justify-center rounded-xl">
          <ChatRoundDots className="size-5" />
        </div>
        <div className="min-w-0">
          <Card.Title className="text-foreground text-sm font-bold md:text-base">
            پاسخ سوال خود را نیافتید؟
          </Card.Title>
          <Card.Description className="text-muted mt-1 text-xs leading-relaxed md:text-sm">
            تیم پشتیبانی ما آماده پاسخگویی و راهنمایی شما در انتخاب و خرید است.
          </Card.Description>
        </div>
      </Card.Header>

      <Card.Footer className="mt-4 flex flex-wrap items-center gap-2.5 p-0 pt-1">
        <Button
          className="gap-2 text-xs font-bold"
          onPress={() => router.push("/contact")}
          size="sm"
          variant="primary"
        >
          ارتباط با پشتیبانی
          <ArrowLeft className="size-4" />
        </Button>
        {supportPhone ? (
          <Button
            className="gap-1.5 text-xs font-medium"
            dir="ltr"
            onPress={() => {
              window.location.href = `tel:${supportPhone}`;
            }}
            size="sm"
            variant="outline"
          >
            <Phone className="text-muted size-3.5" />
            <span>{supportPhone}</span>
          </Button>
        ) : supportEmail ? (
          <Button
            className="gap-1.5 text-xs font-medium"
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
      </Card.Footer>
    </Card>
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
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-12">
      {/* Sidebar Guide Column */}
      <div className="flex flex-col gap-6 lg:sticky lg:top-28 lg:col-span-5 lg:self-start">
        <div>
          <h2
            className="text-foreground text-2xl font-black tracking-tight md:text-3xl lg:text-4xl"
            id="faq-heading"
          >
            پرسش‌های پرتکرار
          </h2>
          <p className="text-muted mt-3 text-sm leading-relaxed md:text-base">
            پاسخ به متداول‌ترین سوالات درباره نحوه سفارش، ارسال، اصالت کالا و
            خرید تعدادی در کلاهت‌باکس.
          </p>
        </div>

        {availableCategories.length > 1 ? (
          <div
            aria-label="دسته‌بندی موضوعی پرسش‌ها"
            className="hide-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1 py-1 sm:flex-wrap"
            role="tablist"
          >
            {availableCategories.map((cat) => {
              const isSelected = selectedCategory === cat.id;

              return (
                <button
                  key={cat.id}
                  aria-selected={isSelected}
                  className={
                    isSelected
                      ? "border-accent bg-accent text-accent-foreground rounded-full border px-4 py-2 text-xs font-black shadow-xs transition-all duration-150"
                      : "border-border/80 bg-surface text-muted hover:border-border hover:text-foreground rounded-full border px-4 py-2 text-xs font-bold transition-all duration-150"
                  }
                  onClick={() => setSelectedCategory(cat.id)}
                  role="tab"
                  type="button"
                >
                  {cat.label}
                </button>
              );
            })}
          </div>
        ) : null}

        {/* Support Card (Desktop) */}
        <SupportCard
          className="hidden lg:block"
          supportEmail={supportEmail}
          supportPhone={supportPhone}
        />
      </div>

      {/* Accordion Column */}
      <div className="flex flex-col lg:col-span-7">
        <Accordion
          allowsMultipleExpanded={false}
          className="flex flex-col gap-3"
          hideSeparator
        >
          {filteredFaqs.map((faq, index) => {
            const formattedIndex = (index + 1).toLocaleString("fa-IR", {
              minimumIntegerDigits: 2,
              useGrouping: false,
            });

            return (
              <Accordion.Item
                key={String(faq.id)}
                className="border-border/80 bg-background hover:border-border rounded-2xl border px-5 transition-colors duration-200 md:px-6"
                id={String(faq.id)}
              >
                <Accordion.Heading>
                  <Accordion.Trigger className="flex w-full cursor-pointer items-center justify-between gap-4 rounded-2xl py-4.5 text-start font-bold md:text-base lg:text-lg">
                    <div className="flex items-center gap-3">
                      <span className="text-muted/60 text-xs font-black tabular-nums md:text-sm">
                        {formattedIndex}
                      </span>
                      <span className="text-foreground leading-relaxed">
                        {faq.question}
                      </span>
                    </div>

                    <Accordion.Indicator className="text-muted ms-auto me-0 shrink-0 transition-transform duration-200" />
                  </Accordion.Trigger>
                </Accordion.Heading>
                <Accordion.Panel>
                  <Accordion.Body className="border-border/60 border-t pt-3.5 pb-5">
                    <div className="rich-text text-sm leading-7">
                      <CmsRichText data={faq.answer} />
                    </div>
                  </Accordion.Body>
                </Accordion.Panel>
              </Accordion.Item>
            );
          })}
        </Accordion>

        {/* Support Card (Mobile) */}
        <SupportCard
          className="mt-6 block lg:hidden"
          supportEmail={supportEmail}
          supportPhone={supportPhone}
        />
      </div>
    </div>
  );
}
