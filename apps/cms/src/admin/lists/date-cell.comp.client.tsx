"use client";

import type { ComponentProps } from "react";

import { NO_VALUE } from "@/shared/lib/staff-format.util";
import { JalaliDateCell } from "@nexload-sdk/payload-fields/admin/jalali-date-cell";

import { TextCell } from "./_text-cell.comp";

/** The Jalali cell of the SDK. That one does not mark a missing date, so the theme could not leave it out on a card. */
export function DateCell({ display, ...props }: ComponentProps<typeof JalaliDateCell>) {
  return props.cellData ? <JalaliDateCell {...props} display={display} /> : <TextCell {...props} text={NO_VALUE} />;
}
