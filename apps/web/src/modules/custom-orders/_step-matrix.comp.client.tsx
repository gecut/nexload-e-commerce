"use client";

import { cn, TextField, ToggleButton, ToggleButtonGroup } from "@heroui/react";
import { CheckCircle as CheckCircleIcon } from "@solar-icons/react-perf/category/ui/Linear";
import { type CSSProperties, useState } from "react";

import { formatNumber, formatPaddedNumber, parseQuantityInput } from "@/shared/lib";
import { FormField, FormNumberInput, TextButton } from "@/shared/ui";

import type { CustomOrderCatalog, WizardDraft } from "./_wizard-state.util";

import { CustomOrderQuestion } from "./_question.comp";
import { splitCells, splitOverBy } from "./_split.util";
import { addToColor, boltNudge, colorTotal, formatPercent, isLightColor } from "./_wizard-flow.util";

export type CustomOrderStepMatrixProps = {
  catalog: CustomOrderCatalog;
  draft: WizardDraft;
  errors: Record<string, string>;
  onChange: (draft: WizardDraft) => void;
};

type Color = CustomOrderCatalog["fabrics"][number]["colors"][number];
type Size = { id: number; title: string };

/** Typed quantity text as a count: empty is zero, anything else that is not a whole number is ignored. */
function readQuantity(text: string): number | null {
  return text.trim() === "" ? 0 : parseQuantityInput(text);
}

function setCell(draft: WizardDraft, code: string, sizeId: number, quantity: number): WizardDraft {
  return {
    ...draft,
    colors: draft.colors.map((color) => color.code === code ? { ...color, sizes: { ...color.sizes, [sizeId]: quantity } } : color),
  };
}

/** A quantity as the field shows it: Persian digits, no grouping, empty for zero. */
function fieldText(quantity: number): string {
  return quantity > 0 ? formatPaddedNumber(quantity, 1) : "";
}

function Swatch({ className, hex }: { className?: string; hex: string }) {
  // The swatch colour is catalog data, not a design token. A light one takes an inset edge so it
  // stays visible on white.
  return (
    <span
      aria-hidden="true"
      className={cn("size-4 shrink-0 rounded-full", isLightColor(hex) && "swatch-light-edge", className)}
      style={{ backgroundColor: hex }}
    />
  );
}

// The builder's one option look (`option-surface`): the same rest, hover and selected states as its tiles.
const chipClassName = "option-surface rounded-card min-h-control h-auto w-full gap-2 px-3 py-2 font-normal";

type BoltLineProps = { capacity: number; discountBasisPoints: number; onAdd: (amount: number) => void; quantity: number };

/**
 * A colour that fills a full fabric («پارچهٔ کامل») says so; one close to it (boltNudge) offers the
 * missing hats. Anything farther says nothing here: the saving shows in the price panel.
 */
function BoltLine({ capacity, discountBasisPoints, onAdd, quantity }: BoltLineProps) {
  const discount = `${formatPercent(discountBasisPoints)}٪`;

  if (quantity > 0 && quantity % capacity === 0) {
    return (
      <p className="type-caption text-event-soft-foreground inline-flex items-center gap-1 font-semibold">
        <CheckCircleIcon aria-hidden="true" className="size-4" />
        پارچهٔ کامل — {discount} تخفیف
      </p>
    );
  }

  const missing = boltNudge(quantity, capacity);

  if (missing === null) return null;

  return (
    <p className="type-caption text-muted flex flex-wrap items-center gap-x-3">
      <span>با {formatNumber(missing)} عدد دیگر از این رنگ، {discount} تخفیف پارچهٔ کامل</span>
      <TextButton className="text-accent min-h-control-sm cursor-pointer font-semibold" onPress={() => onAdd(missing)} type="button">
        افزودن {formatNumber(missing)} عدد
      </TextButton>
    </p>
  );
}

type TotalLineProps = { error?: string; onChange: (quantity: number) => void; total: number };

/** The total as a sentence with «تغییر»; pressing it (or an error on it) turns the line into the field. */
function TotalLine({ error, onChange, total }: TotalLineProps) {
  const [editing, setEditing] = useState(false);

  if (editing || error) {
    return (
      <FormField
        autoFocus={editing}
        className="reveal-in"
        error={error}
        label="تعداد کل"
        onChange={(text) => {
          const quantity = readQuantity(text);

          if (quantity !== null) onChange(quantity);
        }}
        value={fieldText(total)}
      >
        <FormNumberInput />
      </FormField>
    );
  }

  return (
    <p className="bg-surface-secondary rounded-card type-body min-h-control flex items-center justify-between gap-3 px-4 py-2">
      <span className="flex items-baseline gap-2">
        <span className="text-muted">تعداد کل</span>
        <span className="font-semibold tabular-nums">{formatNumber(total)} عدد</span>
      </span>
      <TextButton className="text-accent min-h-control-sm cursor-pointer font-semibold" onPress={() => setEditing(true)} type="button">
        تغییر
      </TextButton>
    </p>
  );
}

/** Past four sizes a row wraps, so a cell keeps room for a three-digit number. */
const MAX_SPLIT_COLUMNS = 4;

type CellProps = { color: Color; isAuto: boolean; onChange: (quantity: number) => void; size: Size; value: number };

/** One colour × size: a field, or, for the last cell, the rest of the total as a value. */
function Cell({ color, isAuto, onChange, size, value }: CellProps) {
  const label = `سایز ${size.title}`;

  if (isAuto) {
    return (
      <div className="grid gap-2">
        <span className="type-label md:sr-only">{label}</span>
        {/* Not a live region: it would repeat on every key typed in the other cells. */}
        {/* The rest of the total, in the accent tint so it reads as worked out, not typed. */}
        <output
          aria-live="off"
          className="bg-accent/10 text-accent rounded-control min-h-control flex items-center justify-center gap-2 px-3 tabular-nums"
        >
          <span className="sr-only">{color.title} — {label}، خودکار: </span>
          <span className="font-semibold">{formatNumber(value)}</span>
          <span aria-hidden="true" className="type-caption">خودکار</span>
        </output>
      </div>
    );
  }

  return (
    <TextField
      aria-label={`${color.title} — ${label}`}
      className="grid min-w-0 gap-2"
      onChange={(text) => {
        const quantity = readQuantity(text);

        if (quantity !== null) onChange(quantity);
      }}
      value={fieldText(value)}
    >
      <span aria-hidden="true" className="type-label md:hidden">{label}</span>
      {/* An input keeps its intrinsic width unless told otherwise; in a two-column phone row it must shrink. */}
      <FormNumberInput className="w-full min-w-0 text-center" placeholder="۰" />
    </TextField>
  );
}

/**
 * Step 2: which colours and sizes. One colour in one size is a sentence with no field; more cells
 * ask for every quantity but the last, which takes the rest of the total by itself.
 */
export function CustomOrderStepMatrix({ catalog, draft, errors, onChange }: CustomOrderStepMatrixProps) {
  const model = catalog.models.find((item) => item.id === draft.modelId);
  const fabric = catalog.fabrics.find((item) => item.id === draft.fabricId);
  const available = fabric?.colors.filter((color) => color.available) ?? [];
  const sizes: Size[] = (model?.allowedSizeIds ?? []).flatMap((id) => {
    const size = catalog.sizes.find((item) => item.id === id);

    return size ? [{ id: Number(size.id), title: size.title }] : [];
  });
  const chosenSizes = sizes.filter((size) => draft.sizeIds.includes(size.id));
  const rows = draft.colors.flatMap((entry) => {
    const color = fabric?.colors.find((item) => item.code === entry.code);

    return color ? [{ color, sizes: entry.sizes, total: colorTotal(entry.sizes) }] : [];
  });
  const cells = splitCells(draft);
  const last = cells.at(-1);
  const over = splitOverBy(draft);
  const overText = over > 0 ? `${formatNumber(over)} عدد بیشتر از تعداد کل` : null;
  const capacity = model && fabric ? Math.floor(fabric.boltLengthCm / model.consumptionCm) : 0;
  const discountBasisPoints = catalog.settings.fullBoltDiscountBasisPoints;
  const showBolts = capacity > 0 && discountBasisPoints > 0;
  const firstSizeId = draft.sizeIds[0];
  const bolt = (code: string, quantity: number) => showBolts && firstSizeId !== undefined ? (
    <BoltLine
      capacity={capacity}
      discountBasisPoints={discountBasisPoints}
      onAdd={(amount) => onChange(addToColor(draft, code, amount, firstSizeId))}
      quantity={quantity}
    />
  ) : null;
  const splitColumns = `repeat(${Math.min(chosenSizes.length, MAX_SPLIT_COLUMNS)}, minmax(0, 1fr))`;
  const [onlyRow] = rows;
  const [onlySize] = chosenSizes;
  const single = rows.length === 1 && chosenSizes.length === 1 && onlyRow && onlySize ? { row: onlyRow, size: onlySize } : null;

  return (
    <div className="grid gap-10">
      <div data-invalid-field={errors.totalQuantity ? "" : undefined}>
        <TotalLine
          error={errors.totalQuantity}
          onChange={(quantity) => onChange({ ...draft, totalQuantity: quantity })}
          total={draft.totalQuantity}
        />
      </div>

      {/* Colours and sizes are two parts of one choice: side by side from lg, one above the other below. */}
      <div className="grid gap-10 lg:grid-cols-2 lg:gap-8">
      <CustomOrderQuestion error={errors.colors} hint="یک یا چند رنگ" title="رنگ">
        <ToggleButtonGroup
          aria-label="رنگ‌ها"
          className="grid w-full grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-2 xl:grid-cols-3"
          isDetached
          onSelectionChange={(keys) => {
            const codes = new Set([...keys].map(String));
            const kept = draft.colors.filter((color) => codes.has(color.code));
            const added = available
              .filter((color) => codes.has(color.code) && !kept.some((entry) => entry.code === color.code))
              .map((color) => ({ code: color.code, sizes: {} }));

            onChange({ ...draft, colors: [...kept, ...added] });
          }}
          selectedKeys={draft.colors.map((color) => color.code)}
          selectionMode="multiple"
        >
          {available.map((color) => (
            <ToggleButton key={color.code} className={cn(chipClassName, "justify-start")} id={color.code}>
              {/* On the selected accent chip a dark swatch would vanish into the fill. */}
              <Swatch className="in-data-[selected=true]:swatch-accent-edge" hex={color.hex} />
              {color.title}
            </ToggleButton>
          ))}
        </ToggleButtonGroup>
      </CustomOrderQuestion>

      <CustomOrderQuestion error={errors.sizes} hint="یک یا چند سایز" title="سایز">
        <ToggleButtonGroup
          aria-label="سایزها"
          className="grid w-full grid-cols-4 gap-2"
          isDetached
          onSelectionChange={(keys) => {
            const ids = new Set([...keys].map(Number));

            onChange({ ...draft, sizeIds: sizes.filter((size) => ids.has(size.id)).map((size) => size.id) });
          }}
          selectedKeys={draft.sizeIds.map(String)}
          selectionMode="multiple"
        >
          {sizes.map((size) => (
            <ToggleButton key={size.id} className={cn(chipClassName, "justify-center")} id={String(size.id)}>
              {size.title}
            </ToggleButton>
          ))}
        </ToggleButtonGroup>
      </CustomOrderQuestion>
      </div>

      {single ? (
        <div className="bg-surface-secondary rounded-card reveal-in grid gap-2 p-4">
          <p className="flex items-center gap-2 font-semibold">
            <CheckCircleIcon aria-hidden="true" className="text-accent size-5 shrink-0" />
            <span>
              {formatNumber(draft.totalQuantity)} عدد {single.row.color.title}، سایز {single.size.title}
            </span>
          </p>
          {bolt(single.row.color.code, single.row.total)}
        </div>
      ) : null}

      {!single && rows.length > 0 && chosenSizes.length > 0 ? (
        <CustomOrderQuestion
          className="reveal-in"
          error={overText ?? errors.matrix}
          hint="خانهٔ آخر خودکار پر می‌شود تا جمع با تعداد کل برابر بماند."
          title="تعداد هر رنگ و سایز"
        >
          <div className="mt-2 grid gap-6 md:gap-4" style={{ "--split-columns": splitColumns } as CSSProperties}>
          {/* From md the sizes head their columns once, like a table, instead of labelling every cell. */}
          <div aria-hidden="true" className="text-muted type-label hidden md:grid md:grid-cols-[9rem_1fr] md:gap-6">
            <span />
            <span className="grid grid-cols-(--split-columns) gap-3 text-center">
              {chosenSizes.map((size) => <span key={size.id}>سایز {size.title}</span>)}
            </span>
          </div>
          {rows.map((row) => (
            // From md the colour sits in its own column, so every row's cells start on one line.
            <div key={row.color.code} className="reveal-in grid gap-3 md:grid-cols-[9rem_1fr] md:gap-6">
              <h4 className="flex items-center gap-2 font-semibold md:min-h-control">
                <Swatch hex={row.color.hex} />
                <span className="min-w-0 break-words">{row.color.title}</span>
                <span className="text-muted type-caption font-normal tabular-nums">{formatNumber(row.total)} عدد</span>
              </h4>
              {/* From sm the chosen sizes share the row evenly, so every row's cells line up and fill it. */}
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-(--split-columns)">
                {chosenSizes.map((size) => (
                  <Cell
                    key={size.id}
                    color={row.color}
                    isAuto={last?.code === row.color.code && last.sizeId === size.id}
                    onChange={(quantity) => onChange(setCell(draft, row.color.code, size.id, quantity))}
                    size={size}
                    value={row.sizes[size.id] ?? 0}
                  />
                ))}
              </div>
              {bolt(row.color.code, row.total) ? <div className="md:col-start-2">{bolt(row.color.code, row.total)}</div> : null}
            </div>
          ))}
          </div>
        </CustomOrderQuestion>
      ) : null}
    </div>
  );
}
