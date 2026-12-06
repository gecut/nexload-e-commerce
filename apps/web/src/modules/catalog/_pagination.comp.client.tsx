"use client";

import { Pagination } from "@/shared/ui";

import { useCatalogCommands, useCatalogData, useCatalogStatus } from "./_context.hook.client";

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
