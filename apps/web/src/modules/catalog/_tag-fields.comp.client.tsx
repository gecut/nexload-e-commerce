"use client";

import { Checkbox, CheckboxGroup, Label } from "@heroui/react";
import { CheckCircle } from "@solar-icons/react-perf/category/ui/Linear";
import { useState } from "react";

import { formatNumber } from "@/shared/lib";
import { TextButton } from "@/shared/ui";

import type { AwaitedCatalogFacets } from "./awaited.types";

const collapsedCount = 10;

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
  const [expanded, setExpanded] = useState(false);

  if (tags.length === 0) {
    return (
      <p className="text-muted type-body">
        ویژگی‌ای برای فیلتر کردن موجود نیست.
      </p>
    );
  }

  return (
    <div className="grid gap-3" data-base-ui-swipe-ignore>
      <CheckboxGroup
        // With the header hidden the visible section title sits outside the group, so the group names itself.
        aria-label={hideHeader ? "ویژگی‌ها" : undefined}
        isDisabled={disabled}
        name="tag"
        onChange={onChange}
        value={selectedTags}
      >
        {!hideHeader ? (
          <div className="mb-4 flex items-center justify-between">
            <Label className="text-foreground type-label">
              ویژگی های مد نظرتان رو انتخاب کنید
            </Label>
            {selectedTags.length > 0 ? (
              <span className="text-accent type-label font-semibold tabular-nums">
                {formatNumber(selectedTags.length)} انتخاب‌شده
              </span>
            ) : null}
          </div>
        ) : null}

        <div className="flex flex-wrap gap-2">
          {/* A long list folds after ten, but a selected tag always stays in view. */}
          {/* Flat language: a soft chip; selection is the accent fill and text, not an edge line. */}
          {(expanded
            ? tags
            : tags.filter(
                (tag, index) =>
                  index < collapsedCount || selectedTags.includes(tag.slug),
              )
          ).map((tag) => (
            <Checkbox
              key={tag.slug}
              className="group bg-surface-secondary pointer-fine:data-[hovered=true]:not-data-[selected=true]:bg-surface-tertiary data-[selected=true]:bg-accent-soft data-[selected=true]:text-accent data-[focus-visible=true]:ring-accent min-h-control-sm rounded-soft type-label duration-fast relative m-0 inline-flex cursor-pointer items-center justify-center gap-1.5 px-3.5 py-1 text-center transition outline-none select-none active:scale-[0.96] data-[disabled=true]:pointer-events-none data-[disabled=true]:opacity-50 data-[focus-visible=true]:ring-2"
              value={tag.slug}
            >
              {({ isSelected }) => (
                <>
                  {isSelected ? (
                    <CheckCircle className="text-accent motion-safe:animate-in fade-in zoom-in-75 duration-fast size-3 shrink-0 transition-transform" />
                  ) : null}
                  <span className="wrap-anywhere">{tag.title}</span>
                </>
              )}
            </Checkbox>
          ))}
        </div>
      </CheckboxGroup>
      {tags.length > collapsedCount ? (
        <TextButton
          aria-expanded={expanded}
          className="text-accent type-label cursor-pointer justify-self-start font-semibold"
          onPress={() => setExpanded((current) => !current)}
          type="button"
        >
          {expanded ? "نمایش کمتر" : `نمایش همه (${formatNumber(tags.length)})`}
        </TextButton>
      ) : null}
    </div>
  );
}
