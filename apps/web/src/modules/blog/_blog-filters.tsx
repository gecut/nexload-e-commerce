import { Button, cn, SearchField } from "@heroui/react";
import Link from "next/link";

import { HiddenInput } from "@/shared/ui/hidden-input";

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
  return `/blogs?category=${encodeURIComponent(slug)}`;
}

function CategoryLink({ href, isCurrent, title }: { href: string; isCurrent: boolean; title: string }) {
  return (
    <li>
      <Link
        aria-current={isCurrent ? "true" : undefined}
        className={cn(
          "border-border/80 bg-background text-muted type-label duration-fast min-h-control-sm inline-flex items-center rounded-full border px-4 transition-colors",
          "hover:border-border hover:text-foreground",
          isCurrent && "border-accent bg-accent text-accent-foreground hover:border-accent hover:text-accent-foreground",
        )}
        href={href}
      >
        {title}
      </Link>
    </li>
  );
}

/** The blog category links and the article search; both are plain links and a GET form, so they work before hydration. */
export function BlogFilters({ activeCategory, categories, className, query }: BlogFiltersProps) {
  return (
    <div className={cn("grid gap-4", className)}>
      <form action="/blogs" className="min-w-0" method="get" role="search">
        {activeCategory ? <HiddenInput name="category" value={activeCategory} /> : null}
        <SearchField aria-label="جست‌وجو در مقاله‌ها" className="w-full min-w-0" defaultValue={query} name="q">
          <SearchField.Group className="rounded-field border-border/80 bg-background focus-within:border-accent focus-within:ring-accent/20 min-h-control-sm min-w-0 border transition-colors focus-within:ring-2">
            <Button
              aria-label="جست‌وجو"
              className="text-muted hover:text-foreground size-control-sm min-w-control-sm shrink-0 rounded-control"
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
      {categories.length > 0 ? (
        <nav aria-label="دسته‌بندی مقاله‌ها">
          <ul className="flex flex-wrap gap-2">
            <CategoryLink href="/blogs" isCurrent={activeCategory === undefined} title="همه" />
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
      ) : null}
    </div>
  );
}
