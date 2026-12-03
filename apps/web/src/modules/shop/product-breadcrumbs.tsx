import { Breadcrumbs } from "@heroui/react";
import { AltArrowLeft as ChevronLeftIcon } from "@solar-icons/react-perf/category/arrows/Linear";
import Link from "next/link";

export type ProductBreadcrumbItem = {
  href?: string;
  label: string;
};

export type ProductBreadcrumbsProps = {
  className?: string;
  items: ProductBreadcrumbItem[];
};

export function ProductBreadcrumbs({
  className = "",
  items,
}: ProductBreadcrumbsProps) {
  return (
    <nav aria-label="مسیر صفحه" className={`mb-6 text-xs sm:text-sm ${className}`}>
      <Breadcrumbs
        className="text-muted flex flex-wrap items-center gap-1.5"
        separator={<ChevronLeftIcon className="size-3.5 shrink-0 opacity-40" />}
      >
        <Breadcrumbs.Item>
          <Link className="hover:text-accent transition-colors" href="/">
            خانه
          </Link>
        </Breadcrumbs.Item>
        {items.map((item, index) => {
          const isLast = index === items.length - 1;

          return (
            <Breadcrumbs.Item
              key={`${item.label}-${index}`}
              className={isLast ? "text-foreground font-bold" : undefined}
            >
              {item.href && !isLast ? (
                <Link
                  className="hover:text-accent transition-colors"
                  href={item.href}
                >
                  {item.label}
                </Link>
              ) : (
                <span className="line-clamp-1 max-w-[240px] sm:max-w-md wrap-anywhere">
                  {item.label}
                </span>
              )}
            </Breadcrumbs.Item>
          );
        })}
      </Breadcrumbs>
    </nav>
  );
}
