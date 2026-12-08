import { EmptyState, LinkButton } from "@/shared/ui";

export type BlogEmptyStateProps = {
  /** True when a category or a search narrowed the list. */
  filtered: boolean;
};

export function BlogEmptyState({ filtered }: BlogEmptyStateProps) {
  return filtered ? (
    <EmptyState
      action={
        <LinkButton href="/blogs" variant="secondary">
          حذف فیلترها
        </LinkButton>
      }
      description="دسته یا عبارت دیگری را امتحان کنید یا فیلترها را حذف کنید."
      title="مقاله‌ای با این فیلترها پیدا نشد"
    />
  ) : (
    <EmptyState
      description="به‌زودی مقاله‌های تازه در این بخش منتشر می‌شوند."
      title="مقاله‌ای برای نمایش وجود ندارد"
    />
  );
}
