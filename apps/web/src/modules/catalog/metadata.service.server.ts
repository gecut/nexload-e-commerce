import "server-only";

import type { Metadata } from "next";

import { formatNumber } from "@/shared/lib";

import { getCatalogFacets } from "./storefront.service.server";

type SearchParams = Record<string, string | string[] | undefined>;

function requestedPage(params: SearchParams, pageOverride?: string): number {
  const raw = pageOverride ?? (typeof params.page === "string" ? params.page : undefined);
  const page = Number(raw ?? 1);

  return Number.isSafeInteger(page) && page > 1 ? page : 1;
}

function hasCatalogFilters(params: SearchParams): boolean {
  return Object.entries(params).some(([key, raw]) => (
    key !== "page" && (Array.isArray(raw) ? raw.length > 0 : Boolean(raw))
  ));
}

export async function categoryPageMetadata(
  slug: string,
  params: SearchParams,
  pageOverride?: string,
): Promise<Metadata> {
  const category = await getCatalogFacets()
    .then((facets) => facets.categories.find((item) => item.slug === slug))
    .catch(() => undefined);
  const page = requestedPage(params, pageOverride);
  const filtered = hasCatalogFilters(params);
  const path = `/shop/c/${encodeURIComponent(slug)}`;
  const title = category?.title ?? "دسته‌بندی محصولات";
  const description = category?.description
    ?? `محصولات دسته ${title} با موجودی واقعی و قیمت تکی و تعدادی شفاف.`;

  return {
    alternates: { canonical: !filtered && page > 1 ? `${path}?page=${page}` : path },
    description,
    robots: filtered ? { follow: true, index: false } : undefined,
    title: page > 1 ? `${title} - صفحه ${formatNumber(page)}` : title,
  };
}
