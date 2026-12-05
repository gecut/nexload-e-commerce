import { EmptyState } from "@/shared/ui/empty-state";
import { LinkButton } from "@/shared/ui/link-button";

export type BlogEmptyStateProps = {
  /** True when a category or a search narrowed the list. */
  filtered: boolean;
};

export function BlogEmptyState({ filtered }: BlogEmptyStateProps) {
  return filtered ? (
    <EmptyState
      action={<LinkButton href="/blogs" variant="secondary">حذف فیلترها</LinkButton>}
      className="bg-background shadow-raised"
      description="دسته یا عبارت دیگری را امتحان کنید یا فیلترها را حذف کنید."
      title="مقاله‌ای با این فیلترها پیدا نشد"
    />
  ) : (
    <EmptyState
      className="bg-background shadow-raised"
      description="پس از انتشار محتوا در CMS، مقاله‌ها در این بخش نمایش داده می‌شوند."
      title="مقاله‌ای برای نمایش وجود ندارد"
    />
  );
}
