import Link from "next/link";

type ShopBreadcrumbsProps = { items: { label: string; href?: string }[] };

export function ShopBreadcrumbs({ items }: ShopBreadcrumbsProps) {
  return (
    <nav aria-label="مسیر صفحه" className="text-muted mb-6 type-caption">
      <ol className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <li>
          <Link
            className="hover:text-accent inline-flex min-h-control-sm items-center"
            href="/"
          >
            خانه
          </Link>
        </li>
        {items.map((item, index) => (
          <li
            key={`${item.label}-${index}`}
            className="flex min-w-0 items-center gap-2"
          >
            <span aria-hidden="true">/</span>
            {item.href ? (
              <Link
                className="hover:text-accent inline-flex min-h-control-sm items-center"
                href={item.href}
              >
                {item.label}
              </Link>
            ) : (
              <span
                aria-current="page"
                className="text-foreground py-1 wrap-anywhere"
              >
                {item.label}
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}
