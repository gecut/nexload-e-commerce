"use client";

import { cn, RadioGroup, ToggleButton } from "@heroui/react";

import { formatNumber, formatPaddedNumber, parseQuantityInput } from "@/shared/lib";
import { CdnImage, FormField, FormNumberInput, RadioTile } from "@/shared/ui";

import type { Estimate } from "./_estimate.util";
import type { CustomOrderCatalog, WizardDraft } from "./_wizard-state.util";

import { CustomOrderQuestion } from "./_question.comp";
import { CustomOrderTierHint } from "./_tier-hint.comp.client";
import { formatPercent, isLightColor, quantityChoices } from "./_wizard-flow.util";

export type CustomOrderStepBaseProps = {
  catalog: CustomOrderCatalog;
  draft: WizardDraft;
  errors: Record<string, string>;
  estimate: Estimate;
  onChange: (draft: WizardDraft) => void;
};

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
    sizeIds: draft.sizeIds.filter((id) => sizeIds.has(id)),
  };
}

type QuantityChoicesProps = {
  minimum: number;
  onPick: (quantity: number) => void;
  tiers: CustomOrderCatalog["settings"]["quantityTiers"];
  total: number;
};

/** The minimum and each quantity tier as a chip, so the tier discounts read as choices (spec C). */
function QuantityChoices({ minimum, onPick, tiers, total }: QuantityChoicesProps) {
  const choices = quantityChoices(minimum, tiers);

  // The minimum alone is no choice: the field's description already names it.
  if (choices.length < 2) return null;

  return (
    <div aria-label="تعدادهای پیشنهادی" className="grid grid-cols-2 gap-2 sm:grid-cols-4" role="group">
      {choices.map((choice) => (
        <ToggleButton
          key={choice.quantity}
          className={cn(
            "option-surface rounded-card min-h-control h-auto w-full flex-col gap-0 px-3 py-2 font-normal",
          )}
          isSelected={choice.quantity === total}
          onChange={() => onPick(choice.quantity)}
        >
          <span className="font-semibold tabular-nums">{formatNumber(choice.quantity)} عدد</span>
          {choice.discountBasisPoints === null ? null : (
            <span className="type-caption">{formatPercent(choice.discountBasisPoints)}٪ تخفیف</span>
          )}
        </ToggleButton>
      ))}
    </div>
  );
}

/** Step 1: the model, its fabric and how many hats. */
export function CustomOrderStepBase({ catalog, draft, errors, estimate, onChange }: CustomOrderStepBaseProps) {
  const model = catalog.models.find((item) => item.id === draft.modelId) ?? null;
  const fabrics = model ? catalog.fabrics.filter((fabric) => model.allowedFabricIds.includes(fabric.id)) : [];
  const nextTier = estimate.kind === "quote" ? estimate.quote.nextTier : null;

  return (
    <div className="grid gap-10">
      <CustomOrderQuestion error={errors.modelId} title="مدل">
        <RadioGroup
          aria-label="مدل کلاه"
          className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4"
          isInvalid={Boolean(errors.modelId)}
          name="model"
          onChange={(value) => onChange(withModel(draft, catalog, Number(value)))}
          value={draft.modelId === null ? "" : String(draft.modelId)}
        >
          {catalog.models.map((item) => (
            <RadioTile
              key={String(item.id)}
              appearance="option"
              aria-label={item.title}
              className="grid gap-3 p-3"
              radius="card"
              value={String(item.id)}
            >
              <span className="bg-surface rounded-card relative block aspect-[4/3] overflow-hidden">
                <CdnImage
                  alt={item.image.alt || item.title}
                  className="object-cover"
                  fallbackType="product"
                  fill
                  media={item.image}
                  sizes="(min-width: 1024px) 14rem, (min-width: 640px) 30vw, 45vw"
                />
              </span>
              <span className="grid gap-1 px-1 pb-1">
                <strong className="font-semibold break-words">{item.title}</strong>
                <span className="type-caption text-muted">حداقل {formatNumber(item.minimumOrderQuantity)} عدد</span>
              </span>
            </RadioTile>
          ))}
        </RadioGroup>
      </CustomOrderQuestion>

      {model ? (
        <CustomOrderQuestion className="reveal-in" error={errors.fabricId} title="پارچه">
          <RadioGroup
            aria-label="پارچه"
            className="grid grid-cols-2 gap-3 sm:gap-4"
            isInvalid={Boolean(errors.fabricId)}
            name="fabric"
            onChange={(value) => onChange({ ...draft, colors: [], fabricId: Number(value) })}
            value={draft.fabricId === null ? "" : String(draft.fabricId)}
          >
            {fabrics.map((fabric) => (
              <RadioTile
                key={String(fabric.id)}
                appearance="option"
                aria-label={fabric.title}
                className="grid gap-3 p-4"
                radius="card"
                value={String(fabric.id)}
              >
                <strong className="font-semibold break-words">{fabric.title}</strong>
                <span aria-hidden="true" className="flex flex-wrap items-center gap-1.5">
                  {fabric.colors.slice(0, SWATCH_LIMIT).map((color) => (
                    // The swatch colour is catalog data, not a design token.
                    // On the selected accent tile a dark swatch would vanish into the fill.
                    <span
                      key={color.code}
                      className={cn("size-4 rounded-full in-data-[selected=true]:swatch-accent-edge", isLightColor(color.hex) && "swatch-light-edge")}
                      style={{ backgroundColor: color.hex }}
                    />
                  ))}
                  {fabric.colors.length > SWATCH_LIMIT ? (
                    <span className="type-caption text-muted">+{formatNumber(fabric.colors.length - SWATCH_LIMIT)}</span>
                  ) : null}
                </span>
              </RadioTile>
            ))}
          </RadioGroup>
        </CustomOrderQuestion>
      ) : null}

      <div className="grid gap-4" data-invalid-field={errors.totalQuantity ? "" : undefined}>
        <FormField
          description={model ? `حداقل ${formatNumber(model.minimumOrderQuantity)} عدد` : undefined}
          error={errors.totalQuantity}
          label="تعداد"
          onChange={(text) => {
            const quantity = text.trim() === "" ? 0 : parseQuantityInput(text);

            if (quantity !== null) onChange({ ...draft, totalQuantity: quantity });
          }}
          value={draft.totalQuantity > 0 ? formatPaddedNumber(draft.totalQuantity, 1) : ""}
        >
          <FormNumberInput />
        </FormField>
        {model ? (
          <QuantityChoices
            minimum={model.minimumOrderQuantity}
            onPick={(quantity) => onChange({ ...draft, totalQuantity: quantity })}
            tiers={catalog.settings.quantityTiers}
            total={draft.totalQuantity}
          />
        ) : null}
        {nextTier ? (
          <CustomOrderTierHint onReach={(quantity) => onChange({ ...draft, totalQuantity: quantity })} tier={nextTier} />
        ) : null}
      </div>
    </div>
  );
}
