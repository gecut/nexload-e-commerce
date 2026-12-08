"use client";

import { cn, TextField, ToggleButton, ToggleButtonGroup } from "@heroui/react";
import { CheckCircle as CheckCircleIcon } from "@solar-icons/react-perf/category/ui/Linear";

import { formatNumber, parseQuantityInput } from "@/shared/lib";
import { FormField, FormNumberInput, StatusRegion, TextButton } from "@/shared/ui";

import type { CustomOrderCatalog, WizardDraft } from "./_wizard-state.util";

import { addToColor, colorTotal } from "./_wizard-flow.util";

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

function Swatch({ hex }: { hex: string }) {
  // The swatch colour is catalog data, not a design token.
  return <span aria-hidden="true" className="size-4 shrink-0 rounded-full" style={{ backgroundColor: hex }} />;
}

type BoltLineProps = { capacity: number; onAdd: (amount: number) => void; quantity: number };

/** How far a colour is from its next full bolt, or how many full bolts it fills. */
function BoltLine({ capacity, onAdd, quantity }: BoltLineProps) {
  if (quantity > 0 && quantity % capacity === 0) {
    return (
      <p className="type-caption text-event-soft-foreground inline-flex items-center gap-1 font-semibold">
        <CheckCircleIcon aria-hidden="true" className="size-4" />
        {formatNumber(quantity / capacity)} طاقهٔ کامل
      </p>
    );
  }

  const missing = capacity - (quantity % capacity);

  return (
    <p className="type-caption text-muted flex flex-wrap items-center gap-x-3">
      <span>
        {formatNumber(quantity)} از {formatNumber(quantity + missing)} — {formatNumber(missing)} عدد تا تخفیف طاقهٔ کامل
      </span>
      <TextButton className="text-accent min-h-control-sm cursor-pointer font-semibold" onPress={() => onAdd(missing)} type="button">
        افزودن {formatNumber(missing)} عدد
      </TextButton>
    </p>
  );
}

type CellProps = { color: Color; onChange: (quantity: number) => void; size: Size; value: number };

function Cell({ color, onChange, size, value }: CellProps) {
  return (
    <TextField
      aria-label={`${color.title} — سایز ${size.title}`}
      onChange={(text) => {
        const quantity = readQuantity(text);

        if (quantity !== null) onChange(quantity);
      }}
      value={value > 0 ? String(value) : ""}
    >
      <FormNumberInput className="w-20" />
    </TextField>
  );
}

/** Step 2: the colours and how the total splits over colour × size. */
export function CustomOrderStepMatrix({ catalog, draft, errors, onChange }: CustomOrderStepMatrixProps) {
  const model = catalog.models.find((item) => item.id === draft.modelId);
  const fabric = catalog.fabrics.find((item) => item.id === draft.fabricId);
  const available = fabric?.colors.filter((color) => color.available) ?? [];
  const sizes: Size[] = (model?.allowedSizeIds ?? []).flatMap((id) => {
    const size = catalog.sizes.find((item) => item.id === id);

    return size ? [{ id: Number(size.id), title: size.title }] : [];
  });
  const rows = draft.colors.flatMap((entry) => {
    const color = fabric?.colors.find((item) => item.code === entry.code);

    return color ? [{ color, sizes: entry.sizes, total: colorTotal(entry.sizes) }] : [];
  });
  const matrixSum = rows.reduce((sum, row) => sum + row.total, 0);
  const remaining = draft.totalQuantity - matrixSum;
  const capacity = model && fabric ? Math.floor(fabric.boltLengthCm / model.consumptionCm) : 0;
  const showBolts = capacity > 0 && catalog.settings.fullBoltDiscountBasisPoints > 0;
  const firstSizeId = sizes[0]?.id;
  const addTo = (code: string) => (amount: number) => {
    if (firstSizeId !== undefined) onChange(addToColor(draft, code, amount, firstSizeId));
  };

  return (
    <div className="grid gap-8">
      <div className="grid gap-3" data-invalid-field={errors.colors ? "" : undefined}>
        <h3 className="type-label">رنگ‌ها</h3>
        <ToggleButtonGroup
          aria-label="رنگ‌ها"
          className="flex w-auto flex-wrap gap-2"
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
            <ToggleButton
              key={color.code}
              className={cn(
                "bg-surface text-foreground rounded-card min-h-control h-auto w-auto gap-2 px-4 py-2 font-normal",
                "data-[hovered=true]:not-data-[selected=true]:bg-surface/70",
                "data-[selected=true]:bg-accent/10 data-[selected=true]:text-accent data-[selected=true]:font-semibold",
              )}
              id={color.code}
            >
              <Swatch hex={color.hex} />
              {color.title}
            </ToggleButton>
          ))}
        </ToggleButtonGroup>
        <StatusRegion message={errors.colors ? { text: errors.colors, tone: "danger" } : null} />
      </div>

      {rows.length > 0 ? (
        <div className="grid gap-4" data-invalid-field={errors.matrix ? "" : undefined}>
          <table className="type-body hidden w-full md:table">
            <caption className="sr-only">تعداد هر رنگ در هر سایز</caption>
            <thead>
              <tr className="text-muted type-label">
                <th className="pb-2 text-start font-semibold" scope="col">رنگ</th>
                {sizes.map((size) => (
                  <th key={size.id} className="pb-2 text-start font-semibold" scope="col">سایز {size.title}</th>
                ))}
                <th className="pb-2 text-end font-semibold" scope="col">جمع</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.color.code} className="align-top">
                  <th className="py-2 pe-3 text-start font-normal" scope="row">
                    <span className="flex min-h-control items-center gap-2">
                      <Swatch hex={row.color.hex} />
                      <span className="break-words">{row.color.title}</span>
                    </span>
                    {showBolts ? <BoltLine capacity={capacity} onAdd={addTo(row.color.code)} quantity={row.total} /> : null}
                  </th>
                  {sizes.map((size) => (
                    <td key={size.id} className="py-2 pe-3">
                      <Cell
                        color={row.color}
                        onChange={(quantity) => onChange(setCell(draft, row.color.code, size.id, quantity))}
                        size={size}
                        value={row.sizes[size.id] ?? 0}
                      />
                    </td>
                  ))}
                  <td className="py-2 text-end font-semibold tabular-nums">
                    <span className="min-h-control inline-flex items-center">{formatNumber(row.total)}</span>
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="type-label text-muted">
                <th className="pt-3 text-start font-semibold" scope="row">جمع</th>
                {sizes.map((size) => (
                  <td key={size.id} className="pt-3 tabular-nums">
                    {formatNumber(rows.reduce((sum, row) => sum + (row.sizes[size.id] ?? 0), 0))}
                  </td>
                ))}
                <td className="text-foreground pt-3 text-end font-semibold tabular-nums">{formatNumber(matrixSum)}</td>
              </tr>
            </tfoot>
          </table>

          <div className="grid gap-6 md:hidden">
            {rows.map((row) => (
              <div key={row.color.code} className="grid gap-3">
                <h3 className="flex items-center gap-2 font-semibold">
                  <Swatch hex={row.color.hex} />
                  <span className="break-words">{row.color.title}</span>
                </h3>
                {sizes.map((size) => (
                  <FormField
                    key={size.id}
                    className="grid grid-cols-2 items-center gap-3"
                    label={`سایز ${size.title}`}
                    onChange={(text) => {
                      const quantity = readQuantity(text);

                      if (quantity !== null) onChange(setCell(draft, row.color.code, size.id, quantity));
                    }}
                    value={(row.sizes[size.id] ?? 0) > 0 ? String(row.sizes[size.id]) : ""}
                  >
                    <FormNumberInput />
                  </FormField>
                ))}
                {showBolts ? <BoltLine capacity={capacity} onAdd={addTo(row.color.code)} quantity={row.total} /> : null}
              </div>
            ))}
          </div>

          <p className={cn("type-body rounded-card px-4 py-3 font-semibold", remaining === 0 ? "tone-success" : "tone-warning")}>
            باقی‌مانده: {formatNumber(remaining)}
          </p>
          <StatusRegion message={errors.matrix ? { text: errors.matrix, tone: "danger" } : null} />
        </div>
      ) : null}

      <div data-invalid-field={errors.totalQuantity ? "" : undefined}>
        <FormField
          error={errors.totalQuantity}
          label="تعداد کل"
          onChange={(text) => {
            const quantity = readQuantity(text);

            if (quantity !== null) onChange({ ...draft, totalQuantity: quantity });
          }}
          value={draft.totalQuantity > 0 ? String(draft.totalQuantity) : ""}
        >
          <FormNumberInput className="sm:max-w-xs" />
        </FormField>
      </div>
    </div>
  );
}
