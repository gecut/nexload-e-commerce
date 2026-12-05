import { Chip } from "@heroui/react";
import { ArrowLeft as ArrowLeftIcon } from "@solar-icons/react-perf/category/arrows/Linear";
import { Bag as BagIcon } from "@solar-icons/react-perf/category/shopping/Linear";
import Link from "next/link";

import { EmptyState } from "@/shared/ui/empty-state";
import { LinkButton } from "@/shared/ui/link-button";

const MAX_CATEGORY_CHIPS = 6;

export type CartEmptyStateProps = {
  /** Site categories, in menu order; the first few become chips. */
  categories: readonly { slug: string; title: string }[];
};

export function CartEmptyState({ categories }: CartEmptyStateProps) {
  const chips = categories.slice(0, MAX_CATEGORY_CHIPS);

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
              {chips.length > 0 ? (
                <div className="border-border/50 mt-7 w-full border-t pt-8">
                  <p className="type-label text-muted mb-4">
                    یا دسته‌بندی‌های محبوب را مرور کنید:
                  </p>
                  <div className="flex flex-wrap items-center justify-center gap-2">
                    {chips.map((category) => (
                      <Link
                        key={category.slug}
                        className="min-h-control-sm inline-flex items-center"
                        href={`/shop/c/${category.slug}`}
                      >
                        <Chip
                          className="hover:border-accent/40 type-label cursor-pointer px-3 py-1 transition-colors"
                          variant="soft"
                        >
                          {category.title}
                        </Chip>
                      </Link>
                    ))}
                  </div>
                </div>
              ) : null}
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
