"use client";

import type { DefaultCellComponentProps } from "payload";

import { smsTemplateText } from "@repo/schema/notifications/sms-template";

import { NO_VALUE } from "@/shared/lib/staff-format.util";

import { TextCell } from "./_text-cell.comp";

/** Which message an SMS was, in the words of «تنظیمات پیامک». The package stores the key of its template. */
export function SmsTemplateCell(props: DefaultCellComponentProps) {
  const value: unknown = props.cellData;

  return <TextCell {...props} text={typeof value === "string" ? smsTemplateText(value) : NO_VALUE} />;
}
