import { cn } from "@heroui/styles";
import Link from "next/link";

export type BreadcrumbItem = {
  href?: string;
  label: string;
};

export type BreadcrumbsProps = {
  className?: string;
  /** The full trail, starting with «خانه» (`/`); the last item is the current page. */
  items: ReadonlyArray<BreadcrumbItem>;
};

// next/link, not HeroUI Breadcrumbs: its react-aria Link reloads the whole
// document because the app has no RouterProvider.
export function Breadcrumbs({ className, items }: BreadcrumbsProps) {
  return (
    <nav aria-label="مسیر صفحه" className={cn("text-muted type-caption", className)}>
      <ol className="flex flex-wrap items-center gap-x-2 gap-y-1">
        {items.map((item, index) => {
          const isLast = index === items.length - 1;

          return (
            <li key={`${item.label}-${index}`} className="flex min-w-0 items-center gap-2">
              {index > 0 ? <span aria-hidden="true">/</span> : null}
              {isLast ? (
                <span aria-current="page" className="text-foreground py-1 wrap-anywhere">
                  {item.label}
                </span>
              ) : item.href ? (
                <Link
                  className="hover:text-accent relative min-h-control-sm inline-flex items-center before:absolute before:inset-y-0 before:-inset-x-3"
                  href={item.href}
                >
                  {item.label}
                </Link>
              ) : (
                <span className="py-1">{item.label}</span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
