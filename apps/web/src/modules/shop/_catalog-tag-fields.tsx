"use client";

import { Checkbox, CheckboxGroup, Label } from "@heroui/react";
import { CheckCircle as CheckIcon } from "@solar-icons/react-perf/category/ui/Linear";

import { formatNumber } from "@/shared/lib/format";

import type { AwaitedCatalogFacets } from "./types";

type CatalogTagFieldsProps = {
  tags: AwaitedCatalogFacets["tags"];
  selectedTags: string[];
  onChange?: (tags: string[]) => void;
  disabled?: boolean;
  hideHeader?: boolean;
};

export function CatalogTagFields({
  tags,
  selectedTags,
  onChange = () => undefined,
  disabled,
  hideHeader = false,
}: CatalogTagFieldsProps) {
  if (tags.length === 0) {
    return (
      <p className="text-muted text-sm leading-relaxed">
        ویژگی‌ای برای فیلتر کردن موجود نیست.
      </p>
    );
  }

  return (
    <div className="grid gap-3" data-base-ui-swipe-ignore>
      <CheckboxGroup
        isDisabled={disabled}
        name="tag"
        onChange={onChange}
        value={selectedTags}
      >
        {!hideHeader ? (
          <div className="mb-4 flex items-center justify-between">
            <Label className="text-foreground text-xs font-bold">
              ویژگی های مد نظرتان رو انتخاب کنید
            </Label>
            {selectedTags.length > 0 ? (
              <span className="text-accent text-xs font-semibold tabular-nums">
                {formatNumber(selectedTags.length)} انتخاب‌شده
              </span>
            ) : null}
          </div>
        ) : null}

        <div className="flex flex-wrap gap-2 pt-1">
          {tags.map((tag) => (
            <Checkbox
              key={tag.slug}
              className="group border-border/70 bg-surface data-[hovered=true]:border-accent/50 data-[hovered=true]:bg-muted/40 data-[selected=true]:border-accent data-[selected=true]:bg-accent/15 data-[selected=true]:text-accent data-[focus-visible=true]:ring-accent relative m-0 inline-flex min-h-8 min-w-20 grow cursor-pointer items-center justify-center gap-1.5 rounded-full border px-2.5 py-1 text-center text-xs font-medium transition-all duration-150 outline-none select-none active:scale-[0.96] data-[disabled=true]:pointer-events-none data-[disabled=true]:opacity-50 data-[focus-visible=true]:ring-2 data-[selected=true]:font-bold"
              value={tag.slug}
            >
              {({ isSelected }) => (
                <>
                  {isSelected ? (
                    <CheckIcon className="text-accent animate-in fade-in zoom-in-75 size-3 shrink-0 transition-transform duration-150" />
                  ) : null}
                  <span className="wrap-anywhere">{tag.title}</span>
                </>
              )}
            </Checkbox>
          ))}
        </div>
      </CheckboxGroup>
    </div>
  );
}
