"use client";

import { Button } from "@heroui/react";

import { CatalogCategoryField } from "./_catalog-category-field";
import { useCatalogCommands, useCatalogData, useCatalogStatus } from "./_catalog-context";
import { CatalogFilterDraftProvider, useCatalogDraft } from "./_catalog-filter-draft-provider";
import { CatalogPriceField } from "./_catalog-price-field";
import { CatalogTagFields } from "./_catalog-tag-fields";

function FilterForm() {
  const { facets } = useCatalogData();
  const { pending } = useCatalogStatus();
  const { commit } = useCatalogCommands();
  const { draft, update, apply } = useCatalogDraft();
  return <form className="grid gap-6" onSubmit={(event) => { event.preventDefault(); apply(); }}>
    <CatalogCategoryField categories={facets.categories} category={draft.category} disabled={pending} onChange={(category) => update({ category })} />
    <CatalogPriceField disabled={pending} maximumAvailablePrice={facets.priceRange?.maximumPrice} maximumPrice={draft.max} minimumPrice={draft.min} onChange={update} />
    <CatalogTagFields disabled={pending} onChange={(tag) => update({ tag })} selectedTags={draft.tag} tags={facets.tags} />
    <Button isDisabled={pending} type="submit" variant="primary">اعمال فیلترها</Button>
    <Button isDisabled={pending} onPress={() => commit({ type: "reset" })} variant="tertiary">پاک کردن همه</Button>
  </form>;
}
export function CatalogFilters() {
  return <CatalogFilterDraftProvider scope="all"><FilterForm /></CatalogFilterDraftProvider>;
}
