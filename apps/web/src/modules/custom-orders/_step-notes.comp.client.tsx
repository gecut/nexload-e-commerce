"use client";

import { formatNumber } from "@/shared/lib";
import { FormField, FormTextArea } from "@/shared/ui";

import type { WizardDraft } from "./_wizard-state.util";

export type CustomOrderStepNotesProps = {
  draft: WizardDraft;
  errors: Record<string, string>;
  onChange: (draft: WizardDraft) => void;
};

const NOTES_MAX_LENGTH = 4_000;

/** Step 4: free notes for the workshop. */
export function CustomOrderStepNotes({ draft, errors, onChange }: CustomOrderStepNotesProps) {
  return (
    <div data-invalid-field={errors.notes ? "" : undefined}>
      <FormField
        description={`${formatNumber(draft.notes.length)} از ${formatNumber(NOTES_MAX_LENGTH)}`}
        error={errors.notes}
        label="توضیحات سفارش (اختیاری)"
        onChange={(notes) => onChange({ ...draft, notes })}
        value={draft.notes}
      >
        <FormTextArea className="rounded-control" />
      </FormField>
    </div>
  );
}
