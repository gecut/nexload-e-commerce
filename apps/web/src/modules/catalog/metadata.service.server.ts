import "server-only";

import type { Metadata } from "next";

import { BRAND_NAME, formatNumber } from "@/shared/lib";

import type { CatalogState } from "./_state.util";

import { catalogHref, wholeShop } from "./_state.util";
import { getCatalogFacets } from "./storefront.service.server";

type Place = Pick<CatalogState, "category" | "page">;

async function placeTexts(slug: string | null): Promise<{ description: string; title: string }> {
  if (slug === null) {
    return {
      description: `محصولات منتشرشده ${BRAND_NAME} با موجودی واقعی و قیمت تکی و تعدادی شفاف.`,
      title: "همه محصولات",
    };
  }
  const { categories } = await getCatalogFacets();
  const category = categories.find((item) => item.slug === slug);
  const name = category?.title ?? "دسته‌بندی محصولات";

  // An emptied panel field can hold an empty text, so every fallback is on "nothing written".
  return {
    description: category?.seoDescription
      || category?.description
      || `محصولات دسته ${name} با موجودی واقعی و قیمت تکی و تعدادی شفاف.`,
    title: category?.seoTitle || name,
  };
}

/** The head of a listing. A filtered view names the unfiltered place as its canonical address; the pages of a place name themselves. */
export async function listingMetadata(state: Place & Partial<CatalogState>): Promise<Metadata> {
  const { category, page } = state;
  const { description, title } = await placeTexts(category);

  return {
    alternates: { canonical: catalogHref(wholeShop({ category, page })) },
    description,
    title: page > 1 ? `${title} - صفحه ${formatNumber(page)}` : title,
  };
}
