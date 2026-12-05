import { Chip } from "@heroui/react";
import { ArrowLeft as ArrowLeftIcon } from "@solar-icons/react-perf/category/arrows/Linear";
import { Bag as BagIcon } from "@solar-icons/react-perf/category/shopping/Linear";
import Link from "next/link";

import { EmptyState } from "@/shared/ui/empty-state";
import { LinkButton } from "@/shared/ui/link-button";

const POPULAR_CATEGORIES = [
  { label: "کلاه‌های بیسبالی", href: "/shop?category=baseball-caps" },
  { label: "کلاه‌های باکت", href: "/shop?category=bucket-caps" },
  { label: "کلاه‌های کپ زمستانه", href: "/shop?category=winter-caps" },
  { label: "اکسسوری‌ها", href: "/shop?category=accessories" },
];

export function CartEmptyState() {
  return (
    <div className="bg-background-secondary page-state-min-height pt-header-clear pb-section">
      <div className="site-container flex flex-col items-center justify-center">
        <EmptyState
          action={
            <>
              <LinkButton href="/shop" size="lg">
                <span>مشاهده محصولات فروشگاه</span>
                <ArrowLeftIcon className="size-4" />
              </LinkButton>
              <div className="border-border/50 mt-7 w-full border-t pt-8">
                <p className="type-label text-muted mb-4">
                  یا دسته‌بندی‌های محبوب را مرور کنید:
                </p>
                <div className="flex flex-wrap items-center justify-center gap-2">
                  {POPULAR_CATEGORIES.map((cat) => (
                    <Link
                      key={cat.href}
                      className="min-h-control-sm inline-flex items-center"
                      href={cat.href}
                    >
                      <Chip
                        className="hover:border-accent/40 type-label cursor-pointer px-3 py-1 transition-colors"
                        variant="soft"
                      >
                        {cat.label}
                      </Chip>
                    </Link>
                  ))}
                </div>
              </div>
            </>
          }
          className="shadow-surface w-full max-w-xl sm:p-12"
          description="هنوز محصولی به سبد خرید خود اضافه نکرده‌اید. برای کشف جدیدترین مدل‌ها و استایل‌های منتخب، می‌توانید از کاتالوگ فروشگاه دیدن کنید."
          icon={<BagIcon className="size-8" />}
          title="سبد خرید شما در حال حاضر خالی است"
          titleAs="h1"
        />
      </div>
    </div>
  );
}
