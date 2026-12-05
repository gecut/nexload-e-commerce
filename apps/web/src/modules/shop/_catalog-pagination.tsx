"use client";

import { Pagination } from "@/shared/ui/pagination";

import { useCatalogCommands, useCatalogData, useCatalogStatus } from "./_catalog-context";

export function CatalogPagination() {
  const { resultPage, totalPages } = useCatalogData();
  const { commit, href } = useCatalogCommands();
  const { pending } = useCatalogStatus();

  return (
    <Pagination
      className="mt-10"
      currentPage={resultPage}
      hrefFor={(page) => href({ type: "page", page })}
      isDisabled={pending}
      onNavigate={(page) => commit({ type: "page", page })}
      totalPages={totalPages}
    />
  );
}
