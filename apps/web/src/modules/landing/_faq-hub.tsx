"use client";

import { Accordion, Button, Card, cn, Tabs } from "@heroui/react";
import { ArrowLeft } from "@solar-icons/react-perf/category/arrows/Linear";
import { Phone } from "@solar-icons/react-perf/category/call/Linear";
import { ChatRoundDots } from "@solar-icons/react-perf/category/messages/Linear";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";

import { formatPaddedNumber } from "@/shared/lib/format";
import { CmsRichText } from "@/shared/ui/cms-rich-text";
import { SectionHeader } from "@/shared/ui/section-header";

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
        <div className="bg-accent/10 text-accent flex size-10 shrink-0 items-center justify-center rounded-control">
          <ChatRoundDots className="size-5" />
        </div>
        <div className="min-w-0">
          <Card.Title className="text-foreground type-body font-semibold">
            پاسخ سوال خود را نیافتید؟
          </Card.Title>
          <Card.Description className="text-muted mt-1 type-body">
            تیم پشتیبانی ما آماده پاسخگویی و راهنمایی شما در انتخاب و خرید است.
          </Card.Description>
        </div>
      </Card.Header>

      <Card.Footer className="mt-4 flex flex-wrap items-center gap-2.5 p-0 pt-1">
        <Button
          className="gap-2 type-label"
          onPress={() => router.push("/contact")}
          size="sm"
          variant="primary"
        >
          ارتباط با پشتیبانی
          <ArrowLeft className="size-4" />
        </Button>
        {supportPhone ? (
          <Button
            className="gap-1.5 type-label"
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
            className="gap-1.5 type-label"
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
    <div className="grid grid-cols-1 gap-block lg:grid-cols-12">
      {/* Sidebar Guide Column */}
      <div className="flex flex-col gap-6 lg:sticky lg:top-28 lg:col-span-5 lg:self-start">
        <SectionHeader
          description="پاسخ به متداول‌ترین سوالات درباره نحوه سفارش، ارسال، اصالت کالا و خرید تعدادی در کلاهت‌باکس."
          id="faq-heading"
          title="پرسش‌های پرتکرار"
        />

        {availableCategories.length > 1 ? (
          <Tabs
            onSelectionChange={(key) => setSelectedCategory(String(key))}
            selectedKey={selectedCategory}
          >
            <Tabs.ListContainer>
              <Tabs.List
                aria-label="دسته‌بندی موضوعی پرسش‌ها"
                className="hide-scrollbar -mx-1 flex w-auto gap-2 overflow-x-auto rounded-none bg-transparent px-1 py-1 sm:flex-wrap"
              >
                {availableCategories.map((cat) => (
                  <Tabs.Tab
                    key={cat.id}
                    className={cn(
                      "border-border/80 bg-surface text-muted h-auto w-auto rounded-full border px-4 py-2 type-label transition duration-fast",
                      "data-[hovered=true]:not-data-[selected=true]:border-border data-[hovered=true]:not-data-[selected=true]:text-foreground",
                      "data-[selected=true]:border-accent data-[selected=true]:bg-accent data-[selected=true]:text-accent-foreground data-[selected=true]:shadow-surface",
                    )}
                    id={cat.id}
                  >
                    {cat.label}
                  </Tabs.Tab>
                ))}
              </Tabs.List>
            </Tabs.ListContainer>
          </Tabs>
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
            const formattedIndex = formatPaddedNumber(index + 1, 2);

            return (
              <Accordion.Item
                key={String(faq.id)}
                className="border-border/80 bg-background hover:border-border rounded-card border px-5 transition-colors duration-base md:px-6"
                id={String(faq.id)}
              >
                <Accordion.Heading>
                  <Accordion.Trigger className="flex w-full cursor-pointer items-center justify-between gap-4 rounded-card py-4.5 text-start type-section-title">
                    <div className="flex items-center gap-3">
                      <span className="text-muted type-label tabular-nums">
                        {formattedIndex}
                      </span>
                      <span className="text-foreground">
                        {faq.question}
                      </span>
                    </div>

                    <Accordion.Indicator className="text-muted ms-auto me-0 shrink-0 transition-transform duration-base" />
                  </Accordion.Trigger>
                </Accordion.Heading>
                <Accordion.Panel>
                  <Accordion.Body className="border-border/60 border-t pt-3.5 pb-5">
                    <div className="rich-text type-body">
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
