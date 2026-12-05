import type { Metadata } from "next";

import { BRAND_NAME } from "@/shared/config/labels";
import { formatNumber } from "@/shared/lib/format";

type BlogRouteProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export async function generateMetadata({
  searchParams,
}: BlogRouteProps): Promise<Metadata> {
  const params = await searchParams;
  const rawPage = typeof params.page === "string" ? Number(params.page) : 1;
  const page = Number.isSafeInteger(rawPage) && rawPage > 1 ? rawPage : 1;
  const filtered = Object.entries(params).some(
    ([key, raw]) =>
      key !== "page" && (Array.isArray(raw) ? raw.length > 0 : Boolean(raw)),
  );

  return {
    alternates: {
      canonical: !filtered && page > 1 ? `/blogs?page=${page}` : "/blogs",
    },
    description: `راهنماها و مقاله‌های ${BRAND_NAME} برای انتخاب، نگهداری و خرید بهتر کلاه.`,
    robots: filtered ? { follow: true, index: false } : undefined,
    title:
      page > 1
        ? `مجله ${BRAND_NAME} - صفحه ${formatNumber(page)}`
        : `مجله ${BRAND_NAME}`,
  };
}

export { BlogIndexPage as default } from "@/modules/blog/server";
