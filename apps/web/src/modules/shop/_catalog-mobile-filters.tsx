"use client";

import { Button, Label, Radio, RadioGroup } from "@heroui/react";
import { useEffect, useRef, useState } from "react";

import { CatalogCategoryField } from "./_catalog-category-field";
import { useCatalogCommands, useCatalogData, useCatalogStatus } from "./_catalog-context";
import { CatalogFilterDraftProvider, useCatalogDraft } from "./_catalog-filter-draft-provider";
import { CatalogPriceField } from "./_catalog-price-field";
import { catalogSortOptions } from "./_catalog-query";
import { CatalogTagFields } from "./_catalog-tag-fields";

import { DrawerSheet } from "@/shared/ui/drawer";

import type { CatalogDraftScope } from "./_catalog-draft";

type Kind = "category" | "price" | "tags" | "sort";
type DrawerLifecycle = { open: boolean; close: () => void; finish: (open: boolean) => void };
type FilterDrawerProps = DrawerLifecycle & { kind: Exclude<Kind, "sort"> };
const titles = { category: "دسته‌بندی", price: "بازه قیمت", tags: "ویژگی‌ها", sort: "مرتب‌سازی" };
function FilterDrawer({ kind, close, open, finish }: FilterDrawerProps) {
  const { facets } = useCatalogData();
  const { pending } = useCatalogStatus();
  const { draft, update, clear, apply } = useCatalogDraft();
  const applyAfterClose = useRef(false);
  const complete = (nextOpen: boolean) => {
    if (!nextOpen && applyAfterClose.current) {
      applyAfterClose.current = false;
      apply();
    }
    finish(nextOpen);
  };
  return <DrawerSheet footer={<div className="flex gap-2"><Button isDisabled={pending} onPress={() => { applyAfterClose.current = true; close(); }} variant="primary">اعمال</Button><Button isDisabled={pending} onPress={clear} variant="tertiary">پاک کردن</Button></div>} onOpenChange={(open) => { if (!open) close(); }} onOpenChangeComplete={complete} open={open} title={titles[kind]}>
    {kind === "category" ? <CatalogCategoryField categories={facets.categories} category={draft.category} disabled={pending} onChange={(category) => update({ category })} /> : null}
    {kind === "price" ? <CatalogPriceField disabled={pending} maximumAvailablePrice={facets.priceRange?.maximumPrice} maximumPrice={draft.max} minimumPrice={draft.min} onChange={update} /> : null}
    {kind === "tags" ? <CatalogTagFields disabled={pending} onChange={(tag) => update({ tag })} selectedTags={draft.tag} tags={facets.tags} /> : null}
  </DrawerSheet>;
}
function SortDrawer({ close, open, finish }: DrawerLifecycle) {
  const { filters, pending } = useCatalogStatus();
  const { commit } = useCatalogCommands();
  const selected = useRef<(typeof catalogSortOptions)[number]["value"] | null>(null);
  const complete = (nextOpen: boolean) => {
    if (!nextOpen && selected.current !== null) {
      const sort = selected.current;
      selected.current = null;
      commit({ type: "sort", sort });
    }
    finish(nextOpen);
  };
  return <DrawerSheet onOpenChange={(open) => { if (!open) close(); }} onOpenChangeComplete={complete} open={open} title={titles.sort}>
    <RadioGroup aria-label="مرتب‌سازی" data-base-ui-swipe-ignore isDisabled={pending} onChange={(value) => {
      const option = catalogSortOptions.find((item) => item.value === value);
      if (option) { selected.current = option.value; close(); }
    }} value={filters.sort}>{catalogSortOptions.map((option) => <Radio key={option.value} value={option.value}><Radio.Control><Radio.Indicator /></Radio.Control><Label>{option.label}</Label></Radio>)}</RadioGroup>
  </DrawerSheet>;
}
function MobileControls() {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState<Kind | null>(null);
  const { facets } = useCatalogData();
  const { filters, pending, identity } = useCatalogStatus();
  const [previousIdentity, setPreviousIdentity] = useState(identity);
  if (previousIdentity !== identity) {
    setPreviousIdentity(identity);
    setOpen(false);
  }
  useEffect(() => {
    const media = window.matchMedia("(min-width: 1024px)");
    const change = () => { if (media.matches) setActive(null); };
    media.addEventListener("change", change);
    return () => media.removeEventListener("change", change);
  }, []);
  const close = () => setOpen(false);
  const finish = (nextOpen: boolean) => { if (!nextOpen) setActive(null); };
  const summary = {
    category: facets.categories.find((item) => item.slug === filters.category)?.title,
    price: filters.min !== null || filters.max !== null ? "فعال" : undefined,
    tags: filters.tag.length ? filters.tag.length.toLocaleString("fa-IR") : undefined,
    sort: catalogSortOptions.find((item) => item.value === filters.sort)?.label,
  };
  return <div className="lg:hidden"><div className="flex gap-2 overflow-x-auto py-2">{(["category", "price", "tags", "sort"] as const).map((kind) => <Button key={kind} aria-haspopup="dialog" className="min-h-11 shrink-0 text-sm" isDisabled={pending} onPress={() => { setActive(kind); setOpen(true); }} variant={summary[kind] ? "secondary" : "ghost"}>{titles[kind]}{summary[kind] ? `: ${summary[kind]}` : ""}</Button>)}</div>
    {active === "sort" ? <SortDrawer close={close} finish={finish} open={open} /> : active ? <CatalogFilterDraftProvider resetOnNavigation={false} scope={active satisfies CatalogDraftScope}><FilterDrawer close={close} finish={finish} kind={active} open={open} /></CatalogFilterDraftProvider> : null}
  </div>;
}
export function CatalogMobileFilters() {
  return <MobileControls />;
}
