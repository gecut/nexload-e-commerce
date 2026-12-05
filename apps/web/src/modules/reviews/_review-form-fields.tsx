"use client";

import { FormField, FormInput, FormTextArea } from "@/shared/ui/form-controls";

export type ReviewFormFieldsProps = {
  body: string;
  /** The body's error; the dialog clears it on change and on close. */
  bodyError: string | undefined;
  onBodyChange: (body: string) => void;
  onTitleChange: (title: string) => void;
  title: string;
};

/** The review dialog's text fields: an optional title and the required body. */
export function ReviewFormFields({
  body,
  bodyError,
  onBodyChange,
  onTitleChange,
  title,
}: ReviewFormFieldsProps) {
  return (
    <>
      {/* Title Input */}
      <FormField label="عنوان دیدگاه (اختیاری)">
        <FormInput
          className="rounded-control type-body min-h-11"
          maxLength={120}
          onChange={(event) => onTitleChange(event.target.value)}
          placeholder="مثلاً: کیفیت دوخت عالی و رنگ دقیقاً مطابق تصویر"
          value={title}
        />
      </FormField>

      {/* Body Textarea */}
      <FormField error={bodyError} isRequired label="متن دیدگاه شما">
        <FormTextArea
          className="rounded-control type-body min-h-28"
          maxLength={4000}
          onChange={(event) => onBodyChange(event.target.value)}
          placeholder="درباره جنس کلاه، فرم نقاب، دوام رنگ و راحتی بند تنظیم توضیح دهید…"
          value={body}
        />
      </FormField>
    </>
  );
}
