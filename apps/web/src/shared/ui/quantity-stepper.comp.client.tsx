"use client";

import { Button, Input } from "@heroui/react";
import { cn } from "@heroui/styles";
import {
  AddCircle,
  MinusCircle,
  TrashBinTrash,
} from "@solar-icons/react-perf/category/ui/Linear";
import { useState } from "react";

import {
  clampQuantity,
  draftForTyped,
  formatNumber,
  type QuantityField,
  readTypedQuantity,
  reconcileDraft,
  visibleDraft,
} from "@/shared/lib";

import { useReturnedFocus } from "./returned-focus.hook.client";

export type QuantityStepperProps = {
  /**
   * The buttons take no press but keep the focus. The field stays editable so
   * focus survives a line going pending between two typed digits; callers queue
   * or coalesce changes.
   */
  isPending?: boolean;
  label: string;
  max?: number | null;
  min?: number;
  onChange(value: number): void;
  /** When set, the decrease button at `min` removes the line instead of being disabled. */
  onRemove?: () => void;
  size?: "md" | "lg";
  value: number;
};

export function QuantityStepper({
  isPending = false,
  label,
  max = null,
  min = 1,
  onChange,
  onRemove,
  size = "md",
  value,
}: QuantityStepperProps) {
  // A press that reaches the last piece disables its own button.
  const place = useReturnedFocus<HTMLDivElement>(isPending);
  // Raw text while the person types, with the committed value it last saw.
  const [storedField, setField] = useState<QuantityField>({
    draft: null,
    value,
  });
  // Every change of the committed value (server cap, button press, rollback)
  // re-checks the draft during render, so the field cannot show stale text.
  const field = reconcileDraft(storedField, value);

  if (field !== storedField) setField(field);
  const shownDraft = visibleDraft(field.draft, value);

  const isAtMin = value <= min;
  const isAtMax = max !== null && value >= max;
  const removes = isAtMin && onRemove !== undefined;
  const buttonSize = size === "lg" ? "size-control-lg" : "size-control";

  return (
    // A single-line control, so a pill. It holds a text field, so it keeps the 3:1 field edge.
    /* flat-exception: form field. */
    <div className="border-field-border bg-field rounded-soft inline-flex items-center gap-1 border p-0.5" ref={place}>
      <Button
        aria-label="افزایش تعداد"
        className={buttonSize}
        isDisabled={isAtMax}
        isIconOnly
        isPending={isPending}
        onPress={() => onChange(clampQuantity(value + 1, min, max))}
        variant="ghost"
      >
        <AddCircle className="size-4" />
      </Button>

      <Input
        aria-label={label}
        className={cn(
          "min-w-0 border-0 bg-transparent text-center font-semibold tabular-nums shadow-none",
          size === "lg" ? "w-16" : "w-12",
        )}
        dir="ltr"
        inputMode="numeric"
        onBlur={() => setField({ draft: null, value })}
        onChange={(event) => {
          const typed = readTypedQuantity(event.target.value, min, max);
          setField({ draft: draftForTyped(typed, value), value });

          if (typed.commit !== null) onChange(typed.commit);
        }}
        type="text"
        value={shownDraft ?? formatNumber(value)}
      />

      <Button
        aria-label={removes ? "حذف از سبد خرید" : "کاهش تعداد"}
        className={buttonSize}
        isDisabled={isAtMin && !removes}
        isIconOnly
        isPending={isPending}
        onPress={() => {
          if (removes) {
            onRemove();
          } else {
            onChange(clampQuantity(value - 1, min, max));
          }
        }}
        variant={removes ? "danger-soft" : "ghost"}
      >
        {removes ? (
          <TrashBinTrash className="size-4" />
        ) : (
          <MinusCircle className="size-4" />
        )}
      </Button>
    </div>
  );
}
