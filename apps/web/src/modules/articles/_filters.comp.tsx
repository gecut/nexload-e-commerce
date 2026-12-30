import { Button, cn, SearchField } from "@heroui/react";
import Link from "next/link";

import { HiddenInput } from "@/shared/ui";

import { blogHref, blogResultsPath } from "./_search-params.util";

type BlogCategoryLink = {
  slug: string;
  title: string;
};

export type BlogFiltersProps = {
  activeCategory?: string;
  categories: readonly BlogCategoryLink[];
  className?: string;
  query?: string;
};

function categoryHref(slug: string): string {
  return blogHref({ category: slug, page: 1 });
}

function CategoryLink({
  href,
  isCurrent,
  title,
}: {
  href: string;
  isCurrent: boolean;
  title: string;
}) {
  return (
    <li>
      <Link
        aria-current={isCurrent ? "true" : undefined}
        className={cn(
          "bg-surface-secondary text-muted type-label duration-fast min-h-control-sm rounded-soft inline-flex items-center px-4 transition-colors",
          "hover:bg-surface-tertiary hover:text-foreground",
          isCurrent &&
            "bg-accent text-accent-foreground hover:bg-accent hover:text-accent-foreground",
        )}
        href={href}
      >
        {title}
      </Link>
    </li>
  );
}

/** The article search: a GET form that keeps the active category, so it works before hydration. */
export function BlogSearch({
  activeCategory,
  className,
  query,
}: Pick<BlogFiltersProps, "activeCategory" | "className" | "query">) {
  return (
    <form
      action={blogResultsPath}
      className={cn("min-w-0", className)}
      method="get"
      role="search"
    >
      {activeCategory ? (
        <HiddenInput name="category" value={activeCategory} />
      ) : null}
      <SearchField
        aria-label="جست‌وجو در مقاله‌ها"
        className="w-full min-w-0"
        defaultValue={query}
        name="q"
      >
        <SearchField.Group className="rounded-soft bg-surface-secondary min-h-control-sm focus-within:ring-focus min-w-0 border-0 transition-colors focus-within:ring-2">
          <Button
            aria-label="جست‌وجو"
            className="text-muted hover:text-foreground size-control-sm min-w-control-sm rounded-soft shrink-0"
            type="submit"
            isIconOnly
            slot={null}
            variant="ghost"
          >
            <SearchField.SearchIcon className="pointer-events-auto ms-0 size-4" />
          </Button>
          <SearchField.Input
            className="placeholder:text-muted type-body min-w-0"
            placeholder="جست‌وجو در عنوان مقاله‌ها..."
          />
        </SearchField.Group>
      </SearchField>
    </form>
  );
}

/**
 * The topic step of the blog header, in the listing-header pattern: a question label and the
 * category links under it. Plain links, so it works before hydration.
 */
export function BlogCategoryStep({
  activeCategory,
  categories,
  className,
}: Pick<BlogFiltersProps, "activeCategory" | "categories" | "className">) {
  if (categories.length === 0) return null;

  return (
    <div className={className}>
      <p className="type-caption mb-2 font-semibold" id="blog-category-label">
        درباره چه چیزی بخوانید؟
      </p>
      <nav aria-labelledby="blog-category-label">
        <ul className="flex flex-wrap gap-2">
          <CategoryLink
            href="/blogs"
            isCurrent={activeCategory === undefined}
            title="همه"
          />
          {categories.map((category) => (
            <CategoryLink
              key={category.slug}
              href={categoryHref(category.slug)}
              isCurrent={category.slug === activeCategory}
              title={category.title}
            />
          ))}
        </ul>
      </nav>
    </div>
  );
}
