"use client";

import { cn, Label, Radio, RadioGroup } from "@heroui/react";
import { Bag as BagIcon } from "@solar-icons/react-perf/category/shopping/Linear";
import { CheckCircle as CheckIcon } from "@solar-icons/react-perf/category/ui/Linear";

import { CdnImage } from "@/shared/ui/cdn-image";
import { TextButton } from "@/shared/ui/text-button";

import type { AwaitedCatalogFacets } from "./types";

type CatalogCategoryFieldProps = {
  categories: AwaitedCatalogFacets["categories"];
  category?: string | null;
  onChange?: (category: string | null) => void;
  disabled?: boolean;
  hideHeader?: boolean;
};

const categoryTileClassName = cn(
  "group relative m-0 flex min-h-control-sm w-full cursor-pointer items-center gap-2.5",
  "rounded-control p-2 text-start type-body font-normal transition duration-fast outline-none select-none",
  "data-[hovered=true]:bg-muted/10 data-[selected=true]:bg-accent/10",
  "data-[focus-visible=true]:ring-accent data-[focus-visible=true]:ring-2",
  "data-[disabled=true]:pointer-events-none data-[disabled=true]:opacity-50",
);

export function CatalogCategoryField({
  categories,
  category,
  onChange = () => undefined,
  disabled,
  hideHeader = false,
}: CatalogCategoryFieldProps) {
  const current = category ?? "";

  return (
    <div className="grid gap-2" data-base-ui-swipe-ignore>
      <RadioGroup
        aria-label="دسته‌بندی محصولات"
        className="grid gap-1"
        isDisabled={disabled}
        name="category"
        onChange={(value) => onChange(value || null)}
        value={current}
      >
        {!hideHeader ? (
          <div className="flex items-center justify-between">
            <Label className="text-foreground type-label">
              دسته‌بندی‌ مدنظرتان رو انتخاب کنید
            </Label>
            {current ? (
              <TextButton
                className="text-muted hover:text-accent type-caption cursor-pointer transition-colors"
                onPress={() => onChange(null)}
                type="button"
              >
                پاک کردن
              </TextButton>
            ) : null}
          </div>
        ) : null}

        <div className="flex flex-col gap-0.5">
          <Radio className="m-0 w-full items-stretch" value="">
            <Radio.Content className={categoryTileClassName}>
              {({ isSelected }) => (
                <>
                  <div className="bg-muted/15 text-muted group-data-[selected=true]:text-accent rounded-control relative flex size-8 shrink-0 items-center justify-center transition-colors">
                    <BagIcon className="size-4" />
                  </div>

                  <span
                    className={cn(
                      "wrap-anywhere transition-colors",
                      isSelected
                        ? "text-accent font-semibold"
                        : "text-foreground group-hover:text-foreground",
                    )}
                  >
                    همه دسته‌ها
                  </span>

                  {isSelected ? (
                    <span className="bg-accent text-accent-foreground shadow-surface ms-auto flex size-4 shrink-0 items-center justify-center rounded-full">
                      <CheckIcon className="size-2.5" />
                    </span>
                  ) : null}
                </>
              )}
            </Radio.Content>
          </Radio>

          {categories.map((item) => (
            <Radio
              key={item.slug}
              className="m-0 w-full items-stretch"
              value={item.slug}
            >
              <Radio.Content className={categoryTileClassName}>
                {({ isSelected }) => (
                  <>
                    <div className="bg-muted/10 rounded-control relative size-8 shrink-0 overflow-hidden">
                      <CdnImage
                        alt={item.image?.alt ?? item.title}
                        className="duration-base object-contain mix-blend-darken transition-transform motion-safe:group-hover:scale-105 motion-reduce:transition-none"
                        fallbackType="generic"
                        fill
                        media={item.image}
                        sizes="32px"
                        variant="thumbnail"
                      />
                    </div>

                    <span
                      className={cn(
                        "wrap-anywhere transition-colors",
                        isSelected
                          ? "text-accent font-semibold"
                          : "text-foreground group-hover:text-foreground",
                      )}
                    >
                      {item.title}
                    </span>

                    {isSelected ? (
                      <span className="bg-accent text-accent-foreground shadow-surface ms-auto flex size-4 shrink-0 items-center justify-center rounded-full">
                        <CheckIcon className="size-2.5" />
                      </span>
                    ) : null}
                  </>
                )}
              </Radio.Content>
            </Radio>
          ))}
        </div>
      </RadioGroup>
    </div>
  );
}
