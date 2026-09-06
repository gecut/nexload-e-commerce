import Link from "next/link";

import { ChevronLeftIcon, ChevronRightIcon } from "@/shared/ui/icons";

type PaginationProps = {
  currentPage: number
  pathname: string
  query?: URLSearchParams
  totalPages: number
};

function pageHref(pathname: string, query: URLSearchParams, page: number): string {
  const next = new URLSearchParams(query);
  if (page <= 1) next.delete("page");
  else next.set("page", String(page));
  const search = next.toString();
  return search ? `${pathname}?${search}` : pathname;
}

export function Pagination({ currentPage, pathname, query = new URLSearchParams(), totalPages }: PaginationProps) {
  if (totalPages <= 1) return null;
  const pages = [...new Set([
    1,
    currentPage - 1,
    currentPage,
    currentPage + 1,
    totalPages,
  ])].filter((page) => page >= 1 && page <= totalPages)
    .sort((left, right) => left - right);

  return (
    <nav aria-label="صفحه‌بندی" className="mt-10 flex flex-wrap items-center justify-center gap-2">
      <Link
        aria-disabled={currentPage <= 1}
        className="inline-flex size-11 items-center justify-center rounded-xl border bg-background text-foreground transition-colors hover:border-accent hover:text-accent aria-disabled:pointer-events-none aria-disabled:opacity-35"
        href={pageHref(pathname, query, Math.max(1, currentPage - 1))}
      >
        <ChevronRightIcon className="size-5" />
        <span className="sr-only">صفحه قبل</span>
      </Link>
      {pages.map((page, index) => {
        const previous = pages[index - 1];
        return (
          <span key={page} className="contents">
            {previous && page - previous > 1 ? <span className="px-1 text-foreground/60">…</span> : null}
            <Link
              aria-current={page === currentPage ? "page" : undefined}
              className="inline-flex size-11 items-center justify-center rounded-xl border bg-background text-sm font-black transition-colors hover:border-accent hover:text-accent aria-[current=page]:border-accent aria-[current=page]:bg-accent aria-[current=page]:text-background"
              href={pageHref(pathname, query, page)}
            >
              {page.toLocaleString("fa-IR")}
            </Link>
          </span>
        );
      })}
      <Link
        aria-disabled={currentPage >= totalPages}
        className="inline-flex size-11 items-center justify-center rounded-xl border bg-background text-foreground transition-colors hover:border-accent hover:text-accent aria-disabled:pointer-events-none aria-disabled:opacity-35"
        href={pageHref(pathname, query, Math.min(totalPages, currentPage + 1))}
      >
        <ChevronLeftIcon className="size-5" />
        <span className="sr-only">صفحه بعد</span>
      </Link>
    </nav>
  );
}
