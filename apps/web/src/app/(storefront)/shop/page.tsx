import type { Metadata } from "next";

import { BRAND_NAME } from "@/shared/config/labels";
import { formatNumber } from "@/shared/lib/format";

type ShopRouteProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export async function generateMetadata({
  searchParams,
}: ShopRouteProps): Promise<Metadata> {
  const params = await searchParams;
  const rawPage = typeof params.page === "string" ? Number(params.page) : 1;
  const page = Number.isSafeInteger(rawPage) && rawPage > 1 ? rawPage : 1;
  const category =
    typeof params.category === "string" && params.category
      ? params.category
      : null;
  const filtered = Object.entries(params).some(
    ([key, raw]) =>
      key !== "page" && (Array.isArray(raw) ? raw.length > 0 : Boolean(raw)),
  );

  const canonical = category
    ? `/shop/c/${encodeURIComponent(category)}${page > 1 ? `?page=${page}` : ""}`
    : !filtered && page > 1
      ? `/shop?page=${page}`
      : "/shop";

  return {
    alternates: { canonical },
    description:
      `محصولات منتشرشده ${BRAND_NAME} با موجودی واقعی و قیمت تکی و تعدادی شفاف.`,
    robots: filtered ? { follow: true, index: false } : undefined,
    title:
      page > 1
        ? `فروشگاه کلاه - صفحه ${formatNumber(page)}`
        : "فروشگاه کلاه",
  };
}

export { ShopPage as default } from "@/modules/shop";
