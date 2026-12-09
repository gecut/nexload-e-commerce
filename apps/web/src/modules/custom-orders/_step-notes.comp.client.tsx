"use client";

import { useState } from "react";

import { formatNumber } from "@/shared/lib";
import { FormField, FormTextArea, TextButton } from "@/shared/ui";

import type { WizardDraft } from "./_wizard-state.util";

export type CustomOrderStepNotesProps = {
  draft: WizardDraft;
  errors: Record<string, string>;
  onChange: (draft: WizardDraft) => void;
};

const NOTES_MAX_LENGTH = 4_000;

/**
 * Notes for the workshop, at the end of the artwork step: a «+ افزودن توضیح برای کارگاه» link until pressed.
 * They show open when the draft already has notes or an error on them.
 */
export function CustomOrderStepNotes({ draft, errors, onChange }: CustomOrderStepNotesProps) {
  const [opened, setOpened] = useState(false);

  if (!opened && draft.notes === "" && !errors.notes) {
    return (
      <TextButton className="text-accent min-h-control-sm cursor-pointer justify-self-start font-semibold" onPress={() => setOpened(true)} type="button">
        + افزودن توضیح برای کارگاه
      </TextButton>
    );
  }

  return (
    <div className={opened ? "reveal-in" : undefined} data-invalid-field={errors.notes ? "" : undefined}>
      <FormField
        autoFocus={opened}
        description={`${formatNumber(draft.notes.length)} از ${formatNumber(NOTES_MAX_LENGTH)}`}
        error={errors.notes}
        label="توضیح برای کارگاه (اختیاری)"
        onChange={(notes) => onChange({ ...draft, notes })}
        value={draft.notes}
      >
        <FormTextArea className="rounded-control" />
      </FormField>
    </div>
  );
}
