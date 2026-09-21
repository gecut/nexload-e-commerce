"use client";

import { Button, SearchField, SearchFieldGroup, SearchFieldInput, SearchFieldSearchIcon } from "@heroui/react";
import { useState } from "react";

import { useCatalogCommands, useCatalogStatus } from "./_catalog-context";

function SearchForm() {
  const { filters, pending } = useCatalogStatus();
  const { commit } = useCatalogCommands();
  const [query, setQuery] = useState(filters.q);
  return <form aria-label="جست‌وجوی محصولات" className="flex gap-2" onSubmit={(event) => { event.preventDefault(); commit({ type: "search", query }); }} role="search">
    <SearchField aria-label="جست‌وجوی محصول" className="min-w-0 flex-1" isDisabled={pending} onChange={setQuery} value={query}>
      <SearchFieldGroup><SearchFieldSearchIcon /><SearchFieldInput placeholder="جست‌وجو در محصولات" /></SearchFieldGroup>
    </SearchField>
    <Button isDisabled={pending} type="submit" variant="primary">جست‌وجو</Button>
  </form>;
}
export function CatalogSearch() {
  const { identity } = useCatalogStatus();
  return <SearchForm key={identity} />;
}
