"use client";

import { Button } from "@heroui/react";
import { type ReactNode, useRef } from "react";

import { DrawerSheet } from "@/shared/ui";

import type { CatalogDrawerProps } from "./_drawer.types";

import { CatalogAvailabilityFields } from "./_availability-fields.comp.client";
import { CatalogBrandFields } from "./_brand-fields.comp.client";
import { CatalogCategoryFields } from "./_category-fields.comp.client";
import { useCatalogData, useCatalogStatus } from "./_context.hook.client";
import { useCatalogDraft } from "./_filter-draft.provider.client";
import { CatalogPriceField } from "./_price-field.comp.client";
import { CatalogTagFields } from "./_tag-fields.comp.client";

function SheetCard({ children, title }: { children: ReactNode; title: string }) {
  return (
    <section className="form-card bg-surface-secondary rounded-card grid gap-3 p-4">
      <h3 className="text-muted type-label">{title}</h3>
      {children}
    </section>
  );
}

/** Category, brand, availability, price and features in one sheet (owner decision 2026-12-08: no category rail above the grid). */
export function CatalogFilterDrawer({ close, open, finish }: CatalogDrawerProps) {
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

  return (
    <DrawerSheet
      footer={
        <div className="gap-inline flex">
          <Button
            className="flex-1"
            isDisabled={pending}
            onPress={() => {
              applyAfterClose.current = true;
              close();
            }}
            variant="primary"
          >
            نمایش نتایج
          </Button>
          <Button isDisabled={pending} onPress={clear} variant="tertiary">
            پاک کردن
          </Button>
        </div>
      }
      onOpenChange={(open) => {
        if (!open) close();
      }}
      onOpenChangeComplete={complete}
      open={open}
      // Nearly full height, so the feature groups are not squeezed into half the screen.
      defaultSnapPoint={0.8}
      title="فیلترها"
    >
      {/* Owner decision 2026-12-09: a white sheet, each section on a grey card with no lines. */}
      <div className="grid gap-3">
        {facets.categories.length > 0 ? (
          <SheetCard title="دسته‌بندی">
            <CatalogCategoryFields
              categories={facets.categories}
              disabled={pending}
              onChange={(category) => update({ category })}
              value={draft.category}
            />
          </SheetCard>
        ) : null}
        {facets.brands.length > 0 ? (
          <SheetCard title="برند">
            <CatalogBrandFields
              brands={facets.brands}
              disabled={pending}
              onChange={(brand) => update({ brand })}
              selectedBrands={draft.brand}
            />
          </SheetCard>
        ) : null}
        <SheetCard title="نمایش">
          <CatalogAvailabilityFields
            disabled={pending}
            hasSale={facets.hasSale}
            inStock={draft.inStock}
            onCard
            onChange={update}
            onSale={draft.onSale}
          />
        </SheetCard>
        <SheetCard title="قیمت هر عدد (تومان)">
          <CatalogPriceField
            disabled={pending}
            hideHeader
            maximumAvailablePrice={facets.priceRange?.maximumPrice}
            maximumPrice={draft.max}
            minimumAvailablePrice={facets.priceRange?.minimumPrice}
            minimumPrice={draft.min}
            onChange={update}
          />
        </SheetCard>
        <SheetCard title="ویژگی‌ها">
          <CatalogTagFields
            disabled={pending}
            onCard
            onChange={(tag) => update({ tag })}
            selectedTags={draft.tag}
            tags={facets.tags}
          />
        </SheetCard>
      </div>
    </DrawerSheet>
  );
}
