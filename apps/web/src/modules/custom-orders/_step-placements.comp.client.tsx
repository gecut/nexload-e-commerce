"use client";

import { Label, RadioGroup, Switch } from "@heroui/react";

import { formatNumber } from "@/shared/lib";
import { RadioTile, StatusMessage, StatusRegion } from "@/shared/ui";

import type { ArtworkPick, CustomOrderCatalog, WizardDraft } from "./_wizard-state.util";

import { CustomOrderArtworkPicker } from "./_artwork-picker.comp.client";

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

function toggled(draft: WizardDraft, placement: Placement, isOn: boolean): WizardDraft {
  const placements = draft.placements.filter((item) => item.code !== placement.code);
  const firstMethod = placement.allowedMethodIds[0];

  if (!isOn || firstMethod === undefined) return { ...draft, placements };

  return { ...draft, placements: [...placements, { code: placement.code, methodId: Number(firstMethod) }] };
}

/** Step 3: optional print or embroidery per placement, each with its artwork file. */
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
    <div className="grid gap-6">
      <p className="type-body text-muted">
        چاپ یا گلدوزی اختیاری است؛ برای هر جایگاهی که فعال کنید، فایل طرح لازم است.
      </p>
      {filesDropped && missingFiles ? (
        <StatusMessage tone="info">انتخاب‌های شما بازیابی شد؛ فایل‌های طرح را دوباره انتخاب کنید.</StatusMessage>
      ) : null}
      <div className="grid gap-4">
        {placements.map((placement) => {
          const selected = draft.placements.find((item) => item.code === placement.code);
          const methodError = errors[`placement.${placement.code}.method`];
          const fileError = rejections[placement.code] ?? errors[`placement.${placement.code}.file`];
          const methods = catalog.decorationMethods.filter((method) => placement.allowedMethodIds.includes(method.id));

          return (
            <div
              key={placement.code}
              className="bg-surface rounded-card grid gap-4 p-4"
              data-invalid-field={methodError || fileError ? "" : undefined}
            >
              <Switch isSelected={Boolean(selected)} onChange={(isOn) => onChange(toggled(draft, placement, isOn))}>
                {/* `Label` renders as a span inside Switch.Content (the <label>), and names the switch. */}
                <Switch.Content className="min-h-control">
                  <Switch.Control>
                    <Switch.Thumb />
                  </Switch.Control>
                  <Label className="font-semibold break-words">{placement.title}</Label>
                </Switch.Content>
              </Switch>
              {selected ? (
                <>
                  <div>
                    <RadioGroup
                      aria-label={`روش تزئین ${placement.title}`}
                      className="grid gap-3 sm:grid-cols-2"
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
                    <StatusRegion
                      className={methodError ? "mt-2" : undefined}
                      message={methodError ? { text: methodError, tone: "danger" } : null}
                    />
                  </div>
                  <CustomOrderArtworkPicker
                    error={fileError}
                    onRemove={() => onRemoveFile(placement.code)}
                    onSelect={(file) => onSelectFile(placement.code, file)}
                    pick={files[placement.code]}
                    placementTitle={placement.title}
                    settings={catalog.settings}
                  />
                </>
              ) : null}
            </div>
          );
        })}
      </div>
      {draft.placements.length === 0 ? <p className="type-body text-muted">سفارش بدون تزئین ثبت می‌شود.</p> : null}
    </div>
  );
}
