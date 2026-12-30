"use client";

import { Pagination } from "@/shared/ui";

import { useCatalogCommands, useCatalogData } from "./listing.feature.client";

export function CatalogPagination() {
  const { resultPage, totalPages } = useCatalogData();
  const { commit, href } = useCatalogCommands();

  return (
    <Pagination
      className="mt-10"
      currentPage={resultPage}
      hrefFor={(page) => href({ type: "page", page })}
      onNavigate={(page) => commit({ type: "page", page })}
      totalPages={totalPages}
    />
  );
}
