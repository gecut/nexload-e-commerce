"use client";

import { Checkbox } from "@heroui/react";
import { CheckCircle } from "@solar-icons/react-perf/category/ui/Linear";

/**
 * One feature tag as a toggle chip, inside a HeroUI `CheckboxGroup`. Flat language: a soft fill;
 * selection fills it fully with the accent. HeroUI v3 renders the hidden input only inside
 * `Checkbox.Content`; without it the chip could not be pressed.
 */
export function TagChip({
  fill = false,
  onCard = false,
  title,
  value,
}: { fill?: boolean; onCard?: boolean; title: string; value: string }) {
  // `fill`: the chip takes its whole grid cell, so a group's chips line up in even columns.
  // `onCard`: on a grey card the soft fill would vanish, so the chip rests on the white surface.
  const rest = onCard ? "bg-surface" : "bg-surface-secondary";

  return (
    <Checkbox className={fill ? "m-0 w-full" : "m-0"} value={value}>
      {({ isSelected }) => (
        <Checkbox.Content className={`${fill ? "w-full" : ""} ${rest} group pointer-fine:data-[hovered=true]:not-data-[selected=true]:bg-surface-tertiary data-[selected=true]:bg-accent data-[selected=true]:text-accent-foreground data-[focus-visible=true]:outline-focus min-h-control-sm rounded-soft type-label duration-fast relative inline-flex cursor-pointer items-center justify-center gap-1.5 px-3.5 py-1 text-center transition outline-none select-none active:scale-[0.96] data-[disabled=true]:pointer-events-none data-[disabled=true]:opacity-50 data-[focus-visible=true]:outline-2 data-[focus-visible=true]:outline-offset-2`}>
          {isSelected ? (
            <CheckCircle
              aria-hidden="true"
              className="motion-safe:animate-in fade-in zoom-in-75 duration-fast size-3.5 shrink-0"
            />
          ) : null}
          <span className="wrap-anywhere">{title}</span>
        </Checkbox.Content>
      )}
    </Checkbox>
  );
}
