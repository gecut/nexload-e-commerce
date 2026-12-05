"use client";

import { Card, Chip, Tabs } from "@heroui/react";
import { InfoCircle as InfoIcon } from "@solar-icons/react-perf/category/ui/Linear";
import Link from "next/link";

import { BRAND_NAME } from "@/shared/config/labels";
import { formatNumber } from "@/shared/lib/format";
import { CmsRichText } from "@/shared/ui/cms-rich-text";
import { CodeText } from "@/shared/ui/code-text";

import type { AwaitedProduct } from "./types";

export type ProductDetailsProps = {
  product: AwaitedProduct;
};

export function ProductDetails({ product }: ProductDetailsProps) {
  const skus = product.variants
    .map((v) => v.sku)
    .filter(Boolean)
    .slice(0, 3);

  return (
    <section
      aria-label="مشخصات و توضیحات محصول"
      className="border-border/80 mt-12 border-t pt-8 md:mt-14 md:pt-10"
    >
      <Tabs defaultSelectedKey="description" variant="secondary">
        <Tabs.List className="border-border/60 rounded-card border-border/70 bg-surface-secondary/40 mb-6 flex flex-col gap-1.5 border p-1.5 sm:flex-row sm:gap-2 sm:rounded-none sm:border-0 sm:border-b sm:bg-transparent sm:p-0 sm:pb-2">
          <Tabs.Tab
            className="data-[selected=true]:bg-surface data-[selected=true]:text-accent data-[selected=true]:border-border/60 text-muted hover:text-foreground rounded-control type-label data-[selected=true]:shadow-surface flex w-full cursor-pointer items-center justify-start border border-transparent px-4 py-2.5 text-start transition sm:w-auto sm:justify-center sm:py-2 sm:text-center sm:data-[selected=true]:border-transparent"
            id="description"
          >
            توضیحات و بررسی محصول
          </Tabs.Tab>
          <Tabs.Tab
            className="data-[selected=true]:bg-surface data-[selected=true]:text-accent data-[selected=true]:border-border/60 text-muted hover:text-foreground rounded-control type-label data-[selected=true]:shadow-surface flex w-full cursor-pointer items-center justify-start border border-transparent px-4 py-2.5 text-start transition sm:w-auto sm:justify-center sm:py-2 sm:text-center sm:data-[selected=true]:border-transparent"
            id="specs"
          >
            مشخصات فنی و عرضه
          </Tabs.Tab>
          <Tabs.Tab
            className="data-[selected=true]:bg-surface data-[selected=true]:text-accent data-[selected=true]:border-border/60 text-muted hover:text-foreground rounded-control type-label data-[selected=true]:shadow-surface flex w-full cursor-pointer items-center justify-start border border-transparent px-4 py-2.5 text-start transition sm:w-auto sm:justify-center sm:py-2 sm:text-center sm:data-[selected=true]:border-transparent"
            id="care"
          >
            راهنمای سایز و نگهداری
          </Tabs.Tab>
        </Tabs.List>

        {/* Tab 1: Description & Highlights */}
        <Tabs.Panel className="focus-visible:outline-none" id="description">
          <div className="gap-block grid lg:grid-cols-12">
            <div className="min-w-0 lg:col-span-8">
              <h2 className="text-foreground type-section-title">
                درباره {product.title}
              </h2>
              {product.description ? (
                <div className="rich-text text-foreground type-body mt-3.5 overflow-x-auto wrap-anywhere">
                  <CmsRichText data={product.description} />
                </div>
              ) : (
                <div className="bg-surface-secondary/50 border-border/60 text-muted rounded-card type-caption mt-3.5 flex items-start gap-3 border p-4">
                  <InfoIcon className="text-accent mt-0.5 size-5 shrink-0" />
                  <p>
                    توضیحات تکمیلی برای این محصول ثبت نشده است. برای اطلاعات
                    بیشتر درباره مدل‌ها یا جنس پارچه می‌توانید با پشتیبانی
                    {BRAND_NAME} در ارتباط باشید.
                  </p>
                </div>
              )}
            </div>

            {/* Quick Highlight Card */}
            <div className="min-w-0 lg:col-span-4">
              <Card className="bg-surface-secondary/50 border-border/80 rounded-card border p-4 sm:p-5">
                <Card.Header className="pb-2.5">
                  <Card.Title className="type-body text-foreground font-semibold">
                    ویژگی‌های برجسته
                  </Card.Title>
                </Card.Header>
                <Card.Content className="grid gap-2.5 pt-0">
                  <div className="border-border/60 type-caption flex items-center justify-between border-b py-2">
                    <span className="text-muted">دسته‌بندی‌ها</span>
                    <span className="text-foreground font-semibold">
                      {product.categories.map((c) => c.title).join("، ") ||
                        "عمومی"}
                    </span>
                  </div>
                  <div className="border-border/60 type-caption flex items-center justify-between border-b py-2">
                    <span className="text-muted">تنوع مدل‌ها</span>
                    <span className="text-foreground font-semibold">
                      {formatNumber(product.variants.length)} مدل
                    </span>
                  </div>
                  <div className="border-border/60 type-caption flex items-center justify-between border-b py-2">
                    <span className="text-muted">نحوه خرید</span>
                    <span className="text-foreground font-semibold">
                      تکی و پلکانی (عمده)
                    </span>
                  </div>

                  {product.tags.length > 0 ? (
                    <div className="pt-2">
                      <span className="text-muted type-caption mb-2 block">
                        برچسب‌ها:
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {product.tags.map((tag) => (
                          <Link
                            key={String(tag.id)}
                            className="inline-flex"
                            href={`/shop?tags=${tag.slug}`}
                          >
                            <Chip
                              className="hover:border-accent cursor-pointer transition-colors"
                              size="sm"
                              variant="secondary"
                            >
                              <Chip.Label>{tag.title}</Chip.Label>
                            </Chip>
                          </Link>
                        ))}
                      </div>
                    </div>
                  ) : null}
                </Card.Content>
              </Card>
            </div>
          </div>
        </Tabs.Panel>

        {/* Tab 2: Technical Specifications */}
        <Tabs.Panel className="focus-visible:outline-none" id="specs">
          <div className="grid gap-3.5 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3">
            <div className="bg-surface border-border/70 rounded-card shadow-surface border p-3.5 sm:p-4">
              <span className="text-muted type-caption block">
                کد / SKU مدل‌ها
              </span>
              <p className="text-foreground type-label mt-1.5">
                {skus.length > 0 ? (
                  <CodeText>{skus.join(" / ")}</CodeText>
                ) : (
                  "ثبت نشده"
                )}
              </p>
            </div>

            <div className="bg-surface border-border/70 rounded-card shadow-surface border p-3.5 sm:p-4">
              <span className="text-muted type-caption block">
                دسته‌بندی اصلی
              </span>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {product.categories.map((c) => (
                  <Link key={String(c.id)} href={`/shop/c/${c.slug}`}>
                    <Chip color="accent" size="sm" variant="soft">
                      <Chip.Label>{c.title}</Chip.Label>
                    </Chip>
                  </Link>
                ))}
              </div>
            </div>

            <div className="bg-surface border-border/70 rounded-card shadow-surface border p-3.5 sm:p-4">
              <span className="text-muted type-caption block">
                تعداد طرح‌ها و تنوع
              </span>
              <p className="text-foreground type-label mt-1.5">
                {formatNumber(product.variants.length)} گزینه انتخابی
              </p>
            </div>

            <div className="bg-surface border-border/70 rounded-card shadow-surface border p-3.5 sm:p-4">
              <span className="text-muted type-caption block">سیاست تخفیف</span>
              <p className="text-foreground type-label mt-1.5">
                {product.hasTierPricing
                  ? "دارای تخفیف پلکانی و تعداد بالا"
                  : "قیمت مقطوع تک‌فروشی"}
              </p>
            </div>

            <div className="bg-surface border-border/70 rounded-card shadow-surface border p-3.5 sm:p-4">
              <span className="text-muted type-caption block">
                نوع بسته‌بندی
              </span>
              <p className="text-foreground type-label mt-1.5">
                جعبه محافظ ضدضربه ویژه کلاه
              </p>
            </div>

            <div className="bg-surface border-border/70 rounded-card shadow-surface border p-3.5 sm:p-4">
              <span className="text-muted type-caption block">نحوه ارسال</span>
              <p className="text-foreground type-label mt-1.5">
                پست پیشتاز / تیپاکس / پیک ویژه
              </p>
            </div>
          </div>
        </Tabs.Panel>

        {/* Tab 3: Sizing & Care Guide */}
        <Tabs.Panel className="focus-visible:outline-none" id="care">
          <div className="grid gap-3.5 sm:gap-4 md:grid-cols-3">
            <div className="bg-surface border-border/70 rounded-card shadow-surface border p-4 sm:p-5">
              <div className="bg-accent/10 text-accent rounded-control type-label mb-2.5 flex size-8 items-center justify-center">
                ۱
              </div>
              <h3 className="text-foreground type-body font-semibold">
                سایز و ریگلاژ تنظیم
              </h3>
              <p className="text-muted type-caption mt-1.5">
                کلاه‌های استاندارد {BRAND_NAME} دارای سگک یا بند تنظیم در پشت سر
                هستند که برای دور سرهای بین ۵۴ تا ۶۲ سانتی‌متر کاملاً ارگونومیک و
                فیت است.
              </p>
            </div>

            <div className="bg-surface border-border/70 rounded-card shadow-surface border p-4 sm:p-5">
              <div className="bg-accent/10 text-accent rounded-control type-label mb-2.5 flex size-8 items-center justify-center">
                ۲
              </div>
              <h3 className="text-foreground type-body font-semibold">
                دستورالعمل شست‌وشو
              </h3>
              <p className="text-muted type-caption mt-1.5">
                برای ماندگاری بهتر فرم نقاب و دوخت گلدوزی، ترجیحاً با آب ولرم
                (کمتر از ۳۰ درجه) و ابر ملایم شسته شود و از قرار دادن در ماشین
                لباسشویی خودداری شود.
              </p>
            </div>

            <div className="bg-surface border-border/70 rounded-card shadow-surface border p-4 sm:p-5">
              <div className="bg-accent/10 text-accent rounded-control type-label mb-2.5 flex size-8 items-center justify-center">
                ۳
              </div>
              <h3 className="text-foreground type-body font-semibold">
                نگهداری و فرم کلاه
              </h3>
              <p className="text-muted type-caption mt-1.5">
                در صورت خیس شدن، داخل کاپ کلاه را با حوله نرم پر کنید تا بدون
                افتادگی و تغییر فرم به طور طبیعی خشک شود.
              </p>
            </div>
          </div>
        </Tabs.Panel>
      </Tabs>
    </section>
  );
}
