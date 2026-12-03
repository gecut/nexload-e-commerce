"use client";

import { buttonVariants } from "@heroui/styles";

import { formatNumber } from "@/shared/lib/format";

import { CatalogActionLink } from "./_catalog-action-link";
import { useCatalogData } from "./_catalog-context";

export function CatalogPagination() {
  const { resultPage, totalPages } = useCatalogData();

  if (totalPages <= 1) return null;
  const pages = [...new Set([1, resultPage - 1, resultPage, resultPage + 1, totalPages])].filter((page) => page >= 1 && page <= totalPages).sort((left, right) => left - right);

  return <nav aria-label="صفحه‌بندی" className="mt-10 flex flex-wrap items-center justify-center gap-2">
    {resultPage > 1 ? <CatalogActionLink action={{ type: "page", page: resultPage - 1 }} className={buttonVariants({ size: "sm", variant: "ghost" })}>صفحه قبل</CatalogActionLink> : null}
    {pages.map((page, index) => <span key={page} className="contents">
      {index > 0 && page - (pages[index - 1] ?? 0) > 1 ? <span className="text-muted px-1">…</span> : null}
      <CatalogActionLink action={{ type: "page", page }} aria-current={page === resultPage ? "page" : undefined} aria-label={`صفحه ${formatNumber(page)}`} className={buttonVariants({ size: "sm", variant: page === resultPage ? "secondary" : "ghost" })}>{formatNumber(page)}</CatalogActionLink>
    </span>)}
    {resultPage < totalPages ? <CatalogActionLink action={{ type: "page", page: resultPage + 1 }} className={buttonVariants({ size: "sm", variant: "ghost" })}>صفحه بعد</CatalogActionLink> : null}
  </nav>;
}
