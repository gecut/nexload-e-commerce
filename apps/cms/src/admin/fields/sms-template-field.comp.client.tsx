"use client";

import type { TextFieldClientProps } from "payload";

import { TextInput, useField } from "@payloadcms/ui";
import { smsTemplateText } from "@repo/schema/notifications/sms-template";

/** Which message an SMS was, in the words of «تنظیمات پیامک». The form keeps the stored key; nobody edits the log. */
export function SmsTemplateField({ field, path: pathFromProps }: TextFieldClientProps) {
  const { path, value } = useField<string>({ potentiallyStalePath: pathFromProps });

  return (
    <TextInput
      className={field.admin?.className}
      description={field.admin?.description}
      label={field.label}
      path={path}
      readOnly
      value={value ? smsTemplateText(value) : ""}
    />
  );
}
