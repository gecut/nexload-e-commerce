"use client";

import { useMemo, useState } from "react";

import type { LandingData } from "./_data.types";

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

/** The questions of the home page, filtered by one topic. Only topics that have a question are offered. */
export function useLandingFaqHub(faqs: LandingData["faqs"]) {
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

  return {
    categories: availableCategories,
    category: selectedCategory,
    faqs: filteredFaqs,
    setCategory: setSelectedCategory,
  };
}
