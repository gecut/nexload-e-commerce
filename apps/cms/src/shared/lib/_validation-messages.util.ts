import type * as z from "zod";

import { match, P } from "ts-pattern";

import { formatNumber } from "@nexload-sdk/persian/digits";

const staffNumber = (value: bigint | number) => formatNumber(value.toString());

const EMPTY = "این بخش خالی است. آن را پر کنید.";
const WRONG_DATE = "این بخش تاریخ درستی نیست. مثلاً ۱۴۰۵/۱۰/۳۰ بنویسید.";

/**
 * The sentence for an issue of zod, or `undefined` when zod's Persian locale has to answer. It stands
 * below its field, and zod does not know the label.
 */
export function persianIssueMessage(issue: z.core.$ZodRawIssue): string | undefined {
  return match(issue)
    .with({ code: "invalid_type", input: P.nullish }, () => EMPTY)
    .with({ code: "invalid_type", expected: "number" }, () => "این بخش باید عدد باشد؛ مثلاً ۱۲.")
    .with({ code: "invalid_type", expected: "int" }, () => "این بخش را بدون اعشار وارد کنید.")
    .with({ code: P.union("too_small", "too_big"), inclusive: false }, () => undefined)
    .with({ code: "too_small", input: "", minimum: 1, origin: "string" }, () => EMPTY)
    .with({ code: "too_small", origin: "string" }, ({ minimum }) => (
      `این بخش کوتاه است. حداقل ${staffNumber(minimum)} حرف بنویسید.`
    ))
    .with({ code: "too_small", origin: P.union("number", "int", "bigint") }, ({ minimum }) => (
      `این بخش باید ${staffNumber(minimum)} یا بیشتر باشد.`
    ))
    .with({ code: "too_small", origin: "array" }, ({ minimum }) => (
      `به این بخش حداقل ${staffNumber(minimum)} مورد اضافه کنید.`
    ))
    .with({ code: "too_big", origin: "string" }, ({ maximum }) => (
      `این بخش بلند است. حداکثر ${staffNumber(maximum)} حرف بنویسید.`
    ))
    .with({ code: "too_big", origin: P.union("number", "int", "bigint") }, ({ maximum }) => (
      `این بخش باید ${staffNumber(maximum)} یا کمتر باشد.`
    ))
    .with({ code: "invalid_format", format: P.union("date", "datetime") }, () => WRONG_DATE)
    .with({ code: "invalid_format", format: "email" }, () => "ایمیل درست نوشته نشده است؛ مثلاً name@example.com.")
    .with({ code: "invalid_format", format: "url" }, () => "لینک را کامل وارد کنید؛ با \u200Ehttps://\u200E شروع می‌شود.")
    .with({ code: "invalid_format" }, () => "این بخش درست نوشته نشده است. دوباره بررسی کنید.")
    .with({ code: "invalid_value" }, () => "برای این بخش یکی از گزینه‌ها را انتخاب کنید.")
    // Open input: the expected types and the origins of zod are open texts, and the copy file has no row for the rest.
    .otherwise(() => undefined);
}
