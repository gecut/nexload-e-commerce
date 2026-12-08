"use client";

import { RadioGroup } from "@heroui/react";

import { formatNumber, parseQuantityInput } from "@/shared/lib";
import { CdnImage, FormField, FormNumberInput, RadioTile, StatusRegion } from "@/shared/ui";

import type { Estimate } from "./_estimate.util";
import type { CustomOrderCatalog, WizardDraft } from "./_wizard-state.util";

import { CustomOrderTierHint } from "./_tier-hint.comp.client";

export type CustomOrderStepBaseProps = {
  catalog: CustomOrderCatalog;
  draft: WizardDraft;
  errors: Record<string, string>;
  estimate: Estimate;
  onChange: (draft: WizardDraft) => void;
};

const tileClassName = "bg-surface data-[hovered=true]:not-data-[selected=true]:bg-surface/70";
const SWATCH_LIMIT = 8;

/** A new model keeps the fabric, sizes and placements it still allows; the rest is cleared. */
function withModel(draft: WizardDraft, catalog: CustomOrderCatalog, modelId: number): WizardDraft {
  const model = catalog.models.find((item) => item.id === modelId);
  const keepsFabric = draft.fabricId !== null && Boolean(model?.allowedFabricIds.includes(draft.fabricId));
  const sizeIds = new Set(model?.allowedSizeIds);

  return {
    ...draft,
    colors: keepsFabric
      ? draft.colors.map((color) => ({
        ...color,
        sizes: Object.fromEntries(Object.entries(color.sizes).filter(([id]) => sizeIds.has(Number(id)))),
      }))
      : [],
    fabricId: keepsFabric ? draft.fabricId : null,
    modelId,
    placements: draft.placements.filter((placement) => model?.placements.some((item) => item.code === placement.code)),
  };
}

function errorMessage(text: string | undefined) {
  return text ? { text, tone: "danger" as const } : null;
}

/** Step 1: the model, its fabric and how many hats. */
export function CustomOrderStepBase({ catalog, draft, errors, estimate, onChange }: CustomOrderStepBaseProps) {
  const model = catalog.models.find((item) => item.id === draft.modelId) ?? null;
  const fabrics = model ? catalog.fabrics.filter((fabric) => model.allowedFabricIds.includes(fabric.id)) : [];
  const nextTier = estimate.kind === "quote" ? estimate.quote.nextTier : null;

  return (
    <div className="grid gap-8">
      <div className="grid gap-3" data-invalid-field={errors.modelId ? "" : undefined}>
        <h3 className="type-label">مدل کلاه</h3>
        <RadioGroup
          aria-label="مدل کلاه"
          className="grid gap-4 sm:grid-cols-2"
          isInvalid={Boolean(errors.modelId)}
          name="model"
          onChange={(value) => onChange(withModel(draft, catalog, Number(value)))}
          value={draft.modelId === null ? "" : String(draft.modelId)}
        >
          {catalog.models.map((item) => (
            <RadioTile
              key={String(item.id)}
              aria-label={item.title}
              className={`${tileClassName} grid gap-3 p-3`}
              radius="card"
              value={String(item.id)}
            >
              <span className="bg-surface-secondary rounded-card relative block aspect-square overflow-hidden">
                <CdnImage
                  alt={item.image.alt || item.title}
                  className="object-cover"
                  fallbackType="product"
                  fill
                  media={item.image}
                  sizes="(min-width: 1024px) 20rem, (min-width: 640px) 45vw, 90vw"
                />
              </span>
              <span className="grid gap-1 px-1 pb-1">
                <strong className="font-semibold break-words">{item.title}</strong>
                <span className="type-caption text-muted">حداقل {formatNumber(item.minimumOrderQuantity)} عدد</span>
              </span>
            </RadioTile>
          ))}
        </RadioGroup>
        <StatusRegion message={errorMessage(errors.modelId)} />
      </div>

      {model ? (
        <div className="grid gap-3" data-invalid-field={errors.fabricId ? "" : undefined}>
          <h3 className="type-label">پارچه</h3>
          <RadioGroup
            aria-label="پارچه"
            className="grid gap-3 sm:grid-cols-2"
            isInvalid={Boolean(errors.fabricId)}
            name="fabric"
            onChange={(value) => onChange({ ...draft, colors: [], fabricId: Number(value) })}
            value={draft.fabricId === null ? "" : String(draft.fabricId)}
          >
            {fabrics.map((fabric) => (
              <RadioTile
                key={String(fabric.id)}
                aria-label={fabric.title}
                className={`${tileClassName} grid gap-3 p-4`}
                radius="card"
                value={String(fabric.id)}
              >
                <strong className="font-semibold break-words">{fabric.title}</strong>
                <span aria-hidden="true" className="flex flex-wrap items-center gap-1.5">
                  {fabric.colors.slice(0, SWATCH_LIMIT).map((color) => (
                    // The swatch colour is catalog data, not a design token.
                    <span key={color.code} className="size-4 rounded-full" style={{ backgroundColor: color.hex }} />
                  ))}
                  {fabric.colors.length > SWATCH_LIMIT ? (
                    <span className="type-caption text-muted">+{formatNumber(fabric.colors.length - SWATCH_LIMIT)}</span>
                  ) : null}
                </span>
              </RadioTile>
            ))}
          </RadioGroup>
          <StatusRegion message={errorMessage(errors.fabricId)} />
        </div>
      ) : null}

      <div className="grid gap-4" data-invalid-field={errors.totalQuantity ? "" : undefined}>
        <FormField
          description={model ? `حداقل ${formatNumber(model.minimumOrderQuantity)} عدد` : undefined}
          error={errors.totalQuantity}
          label="تعداد کل"
          onChange={(text) => {
            const quantity = text.trim() === "" ? 0 : parseQuantityInput(text);

            if (quantity !== null) onChange({ ...draft, totalQuantity: quantity });
          }}
          value={draft.totalQuantity > 0 ? String(draft.totalQuantity) : ""}
        >
          <FormNumberInput className="sm:max-w-xs" />
        </FormField>
        {nextTier ? (
          <CustomOrderTierHint onReach={(quantity) => onChange({ ...draft, totalQuantity: quantity })} tier={nextTier} />
        ) : null}
      </div>
    </div>
  );
}
