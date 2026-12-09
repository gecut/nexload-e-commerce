"use client";

import { RadioGroup, ToggleButton, ToggleButtonGroup } from "@heroui/react";

import { formatNumber } from "@/shared/lib";
import { RadioTile, StatusMessage, StatusRegion } from "@/shared/ui";

import type { ArtworkPick, CustomOrderCatalog, WizardDraft } from "./_wizard-state.util";

import { CustomOrderArtworkPicker } from "./_artwork-picker.comp.client";
import { CustomOrderQuestion } from "./_question.comp";
import { CustomOrderStepNotes } from "./_step-notes.comp.client";

export type CustomOrderStepPlacementsProps = {
  catalog: CustomOrderCatalog;
  draft: WizardDraft;
  errors: Record<string, string>;
  files: Record<string, ArtworkPick>;
  /** A restored draft lost its files; the notice shows until every active placement has one again. */
  filesDropped: boolean;
  onChange: (draft: WizardDraft) => void;
  onRemoveFile: (code: string) => void;
  onSelectFile: (code: string, file: File) => void;
  rejections: Record<string, string>;
};

type Placement = CustomOrderCatalog["models"][number]["placements"][number];

/** The chosen placements keep their method; a newly chosen one starts on its first allowed method. */
function withPlacements(draft: WizardDraft, placements: Placement[], codes: Set<string>): WizardDraft {
  return {
    ...draft,
    placements: placements.flatMap((placement) => {
      if (!codes.has(placement.code)) return [];
      const kept = draft.placements.find((item) => item.code === placement.code);
      const firstMethod = placement.allowedMethodIds[0];

      if (kept) return [kept];

      return firstMethod === undefined ? [] : [{ code: placement.code, methodId: Number(firstMethod) }];
    }),
  };
}

/**
 * Step 3: with or without a design first; the placements (each with its method and artwork file)
 * appear only for «با طرح شما». Notes sit behind a link at the end.
 */
export function CustomOrderStepPlacements({
  catalog,
  draft,
  errors,
  files,
  filesDropped,
  onChange,
  onRemoveFile,
  onSelectFile,
  rejections,
}: CustomOrderStepPlacementsProps) {
  const model = catalog.models.find((item) => item.id === draft.modelId);
  const placements = model?.placements ?? [];
  const missingFiles = draft.placements.some((placement) => !files[placement.code]);

  return (
    <div className="grid gap-10">
      <div data-invalid-field={errors.decoration && draft.decoration !== "custom" ? "" : undefined}>
        <RadioGroup
          aria-label="طرح"
          className="grid grid-cols-2 gap-3 sm:gap-4"
          isInvalid={Boolean(errors.decoration) && draft.decoration !== "custom"}
          name="decoration"
          onChange={(value) => onChange(value === "none"
            ? { ...draft, decoration: "none", placements: [] }
            : { ...draft, decoration: "custom" })}
          value={draft.decoration ?? ""}
        >
          <RadioTile appearance="option" className="grid gap-1 p-4" radius="card" value="none">
            <strong className="font-semibold">بدون طرح</strong>
            <span className="type-caption text-muted">کلاه ساده، بدون چاپ و گلدوزی</span>
          </RadioTile>
          <RadioTile appearance="option" className="grid gap-1 p-4" radius="card" value="custom">
            <strong className="font-semibold">با طرح شما</strong>
            <span className="type-caption text-muted">چاپ یا گلدوزی طرح دلخواه</span>
          </RadioTile>
        </RadioGroup>
        {/* With a design chosen, the placement error shows under the placements instead. */}
        <StatusRegion
          className={errors.decoration && draft.decoration !== "custom" ? "mt-2" : undefined}
          message={errors.decoration && draft.decoration !== "custom" ? { text: errors.decoration, tone: "danger" } : null}
        />
      </div>
      {draft.decoration === "custom" ? (
        <CustomOrderQuestion
          className="reveal-in"
          error={errors.decoration}
          hint="یک یا چند جایگاه؛ برای هر جایگاه یک فایل طرح لازم است."
          title="جایگاه طرح"
        >
          {/* The same option chips as the colours and sizes: a placement is chosen, not switched on. */}
          <ToggleButtonGroup
            aria-label="جایگاه‌های طرح"
            className="grid w-full grid-cols-2 gap-2 sm:grid-cols-3"
            isDetached
            onSelectionChange={(keys) => onChange(withPlacements(draft, placements, new Set([...keys].map(String))))}
            selectedKeys={draft.placements.map((placement) => placement.code)}
            selectionMode="multiple"
          >
            {placements.map((placement) => (
              <ToggleButton
                key={placement.code}
                className="option-surface rounded-card min-h-control h-auto w-full px-3 py-2 font-normal"
                id={placement.code}
              >
                {placement.title}
              </ToggleButton>
            ))}
          </ToggleButtonGroup>
          {filesDropped && missingFiles ? (
            <StatusMessage tone="info">انتخاب‌های شما بازیابی شد؛ فایل‌های طرح را دوباره انتخاب کنید.</StatusMessage>
          ) : null}
        </CustomOrderQuestion>
      ) : null}

      {/* Each chosen placement asks for its method and file, in the order the model lists them. */}
      {draft.decoration === "custom"
        ? placements.flatMap((placement) => {
          const selected = draft.placements.find((item) => item.code === placement.code);

          if (!selected) return [];
          const methodError = errors[`placement.${placement.code}.method`];
          const fileError = rejections[placement.code] ?? errors[`placement.${placement.code}.file`];
          const methods = catalog.decorationMethods.filter((method) => placement.allowedMethodIds.includes(method.id));

          return [
            <section
              key={placement.code}
              aria-label={`طرح ${placement.title}`}
              className="reveal-in grid gap-3"
              data-invalid-field={methodError || fileError ? "" : undefined}
            >
              <CustomOrderQuestion
                error={methodError}
                hint="روش اجرا را انتخاب کنید و فایل طرح این جایگاه را بفرستید."
                title={`طرح ${placement.title}`}
              >
                <RadioGroup
                  aria-label={`روش اجرای طرح ${placement.title}`}
                  className="grid grid-cols-2 gap-3 sm:gap-4"
                  isInvalid={Boolean(methodError)}
                  name={`method-${placement.code}`}
                  onChange={(value) => onChange({
                    ...draft,
                    placements: draft.placements.map((item) => item.code === placement.code ? { ...item, methodId: Number(value) } : item),
                  })}
                  value={String(selected.methodId)}
                >
                  {methods.map((method) => (
                    <RadioTile
                      key={String(method.id)}
                      appearance="option"
                      aria-label={`${method.title}، ${formatNumber(method.unitPrice)} تومان برای هر عدد`}
                      className="grid gap-1 p-4"
                      radius="card"
                      value={String(method.id)}
                    >
                      <strong className="font-semibold">{method.title}</strong>
                      <span className="type-caption text-muted">{formatNumber(method.unitPrice)} تومان برای هر عدد</span>
                    </RadioTile>
                  ))}
                </RadioGroup>
              </CustomOrderQuestion>
              <CustomOrderArtworkPicker
                error={fileError}
                onRemove={() => onRemoveFile(placement.code)}
                onSelect={(file) => onSelectFile(placement.code, file)}
                pick={files[placement.code]}
                placementTitle={placement.title}
                settings={catalog.settings}
              />
            </section>,
          ];
        })
        : null}
      <CustomOrderStepNotes draft={draft} errors={errors} onChange={onChange} />
    </div>
  );
}
