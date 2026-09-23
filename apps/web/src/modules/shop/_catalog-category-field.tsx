"use client";

import { Label, Radio, RadioGroup, cn } from "@heroui/react";
import { Bag as BagIcon } from "@solar-icons/react-perf/category/shopping/Linear";
import { CheckCircle as CheckIcon } from "@solar-icons/react-perf/category/ui/Linear";
import Image from "next/image";

import type { AwaitedCatalogFacets } from "./types";

type CatalogCategoryFieldProps = {
  categories: AwaitedCatalogFacets["categories"];
  category?: string | null;
  onChange?: (category: string | null) => void;
  disabled?: boolean;
  hideHeader?: boolean;
};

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
            <Label className="text-foreground text-xs font-bold">
              دسته‌بندی‌ مدنظرتان رو انتخاب کنید
            </Label>
            {current ? (
              <button
                className="text-muted-foreground hover:text-accent cursor-pointer text-xs transition-colors"
                onClick={() => onChange(null)}
                type="button"
              >
                پاک کردن
              </button>
            ) : null}
          </div>
        ) : null}

        <div className="flex flex-col gap-0.5">
          <Radio
            className={cn(
              "group relative m-0 flex min-h-8 w-full cursor-pointer items-center gap-2.5",
              "rounded-lg p-2 text-xs transition-all duration-150 outline-none select-none sm:text-sm",
              "data-[hovered=true]:bg-muted/10 data-[selected=true]:bg-accent/10",
              "data-[focus-visible=true]:ring-accent data-[focus-visible=true]:ring-2",
              "data-[disabled=true]:pointer-events-none data-[disabled=true]:opacity-50",
            )}
            value=""
          >
            {({ isSelected }) => (
              <>
                <div className="bg-muted/15 text-muted-foreground group-data-[selected=true]:text-accent relative flex size-8 shrink-0 items-center justify-center rounded-md transition-colors">
                  <BagIcon className="size-4" />
                </div>

                <span
                  className={cn(
                    "wrap-anywhere transition-colors",
                    isSelected
                      ? "text-accent font-bold"
                      : "text-foreground/80 group-hover:text-foreground",
                  )}
                >
                  همه دسته‌ها
                </span>

                {isSelected ? (
                  <span className="bg-accent text-accent-foreground ms-auto flex size-4 shrink-0 items-center justify-center rounded-full shadow-2xs">
                    <CheckIcon className="size-2.5" />
                  </span>
                ) : null}
              </>
            )}
          </Radio>

          {categories.map((item) => (
            <Radio
              key={item.slug}
              className={cn(
                "group relative m-0 flex min-h-8 w-full cursor-pointer items-center gap-2.5",
                "rounded-lg p-2 text-xs transition-all duration-150 outline-none select-none sm:text-sm",
                "data-[hovered=true]:bg-muted/10 data-[selected=true]:bg-accent/10",
                "data-[focus-visible=true]:ring-accent data-[focus-visible=true]:ring-2",
                "data-[disabled=true]:pointer-events-none data-[disabled=true]:opacity-50",
              )}
              value={item.slug}
            >
              {({ isSelected }) => (
                <>
                  <div className="bg-muted/10 relative size-8 shrink-0 overflow-hidden rounded-md">
                    {item.image ? (
                      <Image
                        alt={item.image.alt}
                        className="object-contain mix-blend-darken transition-transform duration-300 motion-safe:group-hover:scale-105 motion-reduce:transition-none"
                        fill
                        sizes="32px"
                        src={item.image.url}
                        unoptimized
                      />
                    ) : (
                      <div className="text-muted grid h-full w-full place-items-center">
                        <BagIcon className="size-4" />
                      </div>
                    )}
                  </div>

                  <span
                    className={cn(
                      "wrap-anywhere transition-colors",
                      isSelected
                        ? "text-accent font-bold"
                        : "text-foreground/80 group-hover:text-foreground",
                    )}
                  >
                    {item.title}
                  </span>

                  {isSelected ? (
                    <span className="bg-accent text-accent-foreground ms-auto flex size-4 shrink-0 items-center justify-center rounded-full shadow-2xs">
                      <CheckIcon className="size-2.5" />
                    </span>
                  ) : null}
                </>
              )}
            </Radio>
          ))}
        </div>
      </RadioGroup>
    </div>
  );
}
