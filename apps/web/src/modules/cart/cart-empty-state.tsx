"use client";

import { Button, Card, Chip } from "@heroui/react";
import { ArrowLeft as ArrowLeftIcon } from "@solar-icons/react-perf/category/arrows/Linear";
import { Bag as BagIcon } from "@solar-icons/react-perf/category/shopping/Linear";
import Link from "next/link";

const POPULAR_CATEGORIES = [
  { label: "کلاه‌های بیسبالی", href: "/shop?category=baseball-caps" },
  { label: "کلاه‌های باکت", href: "/shop?category=bucket-caps" },
  { label: "کلاه‌های کپ زمستانه", href: "/shop?category=winter-caps" },
  { label: "اکسسوری‌ها", href: "/shop?category=accessories" },
];

export function CartEmptyState() {
  return (
    <div className="bg-background-secondary min-h-[70dvh] pt-24 pb-20 md:pt-32">
      <div className="site-container flex flex-col items-center justify-center">
        <Card
          className="w-full max-w-xl text-center p-8 sm:p-12 border border-border/60 shadow-sm"
          variant="secondary"
        >
          <div className="mx-auto flex size-20 sm:size-24 items-center justify-center rounded-3xl bg-accent/10 text-accent ring-8 ring-accent/5">
            <BagIcon className="size-10 sm:size-12" />
          </div>

          <h2 className="mt-6 text-xl sm:text-2xl font-black text-foreground">
            سبد خرید شما در حال حاضر خالی است
          </h2>

          <p className="mt-2.5 text-sm leading-7 text-muted max-w-md mx-auto">
            هنوز محصولی به سبد خرید خود اضافه نکرده‌اید. برای کشف جدیدترین
            مدل‌ها و استایل‌های منتخب، می‌توانید از کاتالوگ فروشگاه دیدن کنید.
          </p>

          <div className="mt-8">
            <Link className="inline-block" href="/shop">
              <Button
                className="gap-2 px-8 min-h-12 text-sm font-bold shadow-md shadow-accent/20 cursor-pointer"
                variant="primary"
              >
                <span>مشاهده محصولات فروشگاه</span>
                <ArrowLeftIcon className="size-4" />
              </Button>
            </Link>
          </div>

          <div className="mt-10 border-t border-border/50 pt-8">
            <p className="text-xs font-bold text-muted mb-4">
              یا دسته‌بندی‌های محبوب را مرور کنید:
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2">
              {POPULAR_CATEGORIES.map((cat) => (
                <Link key={cat.href} href={cat.href}>
                  <Chip
                    className="cursor-pointer hover:border-accent/40 transition-colors py-1 px-3 text-xs"
                    variant="soft"
                  >
                    {cat.label}
                  </Chip>
                </Link>
              ))}
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
