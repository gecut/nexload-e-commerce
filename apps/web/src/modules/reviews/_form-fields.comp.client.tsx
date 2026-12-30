"use client";

import { FormField, FormInput, FormTextArea } from "@/shared/ui";

import { reviewBounds } from "./_bounds.constants";

type ReviewFormFieldsProps = {
  body: string;
  /** The body's error; a change or closing the dialog clears it. */
  bodyError: string | undefined;
  onBodyChange: (body: string) => void;
  onTitleChange: (title: string) => void;
  title: string;
  /** The title's error; it goes in the same way. */
  titleError?: string | undefined;
};

/** The review dialog's text fields: an optional title and the required body. */
export function ReviewFormFields({
  body,
  bodyError,
  onBodyChange,
  onTitleChange,
  title,
  titleError,
}: ReviewFormFieldsProps) {
  return (
    <>
      {/* Title Input */}
      <FormField error={titleError} label="عنوان دیدگاه (اختیاری)">
        <FormInput
          className="rounded-control type-body min-h-11"
          maxLength={reviewBounds.title.maxLength}
          onChange={(event) => onTitleChange(event.target.value)}
          placeholder="مثلاً: کیفیت دوخت عالی و رنگ دقیقاً مطابق تصویر"
          value={title}
        />
      </FormField>

      {/* Body Textarea */}
      <FormField error={bodyError} isRequired label="متن دیدگاه شما">
        <FormTextArea
          className="rounded-control type-body min-h-28"
          maxLength={reviewBounds.body.maxLength}
          onChange={(event) => onBodyChange(event.target.value)}
          placeholder="درباره کیفیت، دوام، اندازه و راحتی استفاده توضیح دهید…"
          value={body}
        />
      </FormField>
    </>
  );
}
