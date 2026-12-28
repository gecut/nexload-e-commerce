export const catalogSortOptions = [
  { value: "newest", label: "جدیدترین" },
  { value: "best-selling", label: "پرفروش‌ترین" },
  { value: "price-asc", label: "کمترین قیمت" },
  { value: "price-desc", label: "بیشترین قیمت" },
] as const;

export type CatalogSort = (typeof catalogSortOptions)[number]["value"];

