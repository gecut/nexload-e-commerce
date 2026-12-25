import type { z } from "zod";

import { type Field, type FieldHook, type LabelFunction, type PayloadRequest, type StaticLabel, ValidationError } from "payload";
import { match, P } from "ts-pattern";

import { formatNumber } from "@nexload-sdk/persian/digits";

import { mapFields } from "./_map-fields.util";

/** Stands for the label, which zod does not know. The sentence reads well with it, too. */
export const UNNAMED_FIELD = "«این بخش»";

const staffNumber = (value: bigint | number) => formatNumber(value.toString());

const EMPTY = `${UNNAMED_FIELD} خالی است. آن را پر کنید.`;
const WRONG_DATE = `${UNNAMED_FIELD} تاریخ درستی نیست. مثلاً ۱۴۰۵/۱۰/۳۰ بنویسید.`;

/** The sentence for an issue of zod, or `undefined` when zod's Persian locale has to answer. */
export function persianIssueMessage(issue: z.core.$ZodRawIssue): string | undefined {
  return match(issue)
    .with({ code: "invalid_type", input: P.nullish }, () => EMPTY)
    .with({ code: "invalid_type", expected: "number" }, () => `${UNNAMED_FIELD} باید عدد باشد؛ مثلاً ۱۲.`)
    .with({ code: "invalid_type", expected: "int" }, () => `${UNNAMED_FIELD} را بدون اعشار وارد کنید.`)
    .with({ code: P.union("too_small", "too_big"), inclusive: false }, () => undefined)
    .with({ code: "too_small", input: "", minimum: 1, origin: "string" }, () => EMPTY)
    .with({ code: "too_small", origin: "string" }, ({ minimum }) => (
      `${UNNAMED_FIELD} کوتاه است. حداقل ${staffNumber(minimum)} حرف بنویسید.`
    ))
    .with({ code: "too_small", origin: P.union("number", "int", "bigint") }, ({ minimum }) => (
      `${UNNAMED_FIELD} باید ${staffNumber(minimum)} یا بیشتر باشد.`
    ))
    .with({ code: "too_small", origin: "array" }, ({ minimum }) => (
      `به ${UNNAMED_FIELD} حداقل ${staffNumber(minimum)} مورد اضافه کنید.`
    ))
    .with({ code: "too_big", origin: "string" }, ({ maximum }) => (
      `${UNNAMED_FIELD} بلند است. حداکثر ${staffNumber(maximum)} حرف بنویسید.`
    ))
    .with({ code: "too_big", origin: P.union("number", "int", "bigint") }, ({ maximum }) => (
      `${UNNAMED_FIELD} باید ${staffNumber(maximum)} یا کمتر باشد.`
    ))
    .with({ code: "invalid_format", format: P.union("date", "datetime") }, () => WRONG_DATE)
    .with({ code: "invalid_format", format: "email" }, () => "ایمیل درست نوشته نشده است؛ مثلاً name@example.com.")
    .with({ code: "invalid_format", format: "url" }, () => "لینک را کامل وارد کنید؛ با \u200Ehttps://\u200E شروع می‌شود.")
    .with({ code: "invalid_format" }, () => `${UNNAMED_FIELD} درست نوشته نشده است. دوباره بررسی کنید.`)
    .with({ code: "invalid_value" }, () => `برای ${UNNAMED_FIELD} یکی از گزینه‌ها را انتخاب کنید.`)
    // Open input: the expected types and the origins of zod are open texts, and the copy file has no row for the rest.
    .otherwise(() => undefined);
}

type FieldLabel = false | LabelFunction | StaticLabel | undefined;

function labelText(label: FieldLabel, { i18n, t }: PayloadRequest): string | undefined {
  if (typeof label === "function") {
    return label({ i18n, t });
  }

  return (typeof label === "object" ? label.fa : label) || undefined;
}

function nameField(error: ValidationError, field: Field, req: PayloadRequest): ValidationError {
  const label = labelText("label" in field ? field.label : undefined, req);
  const { errors } = error.data;
  const firstOfEachPath = errors.filter(({ path }, index) => (
    errors.findIndex((candidate) => candidate.path === path) === index
  ));

  if (!label) {
    return new ValidationError({ errors: firstOfEachPath, req }, req.t);
  }

  return new ValidationError({
    errors: firstOfEachPath.map((entry) => ({
      ...entry,
      label,
      message: entry.message.replaceAll(UNNAMED_FIELD, () => `«${label}»`),
    })),
    req,
  }, req.t);
}

const withFieldName = (hook: FieldHook, field: Field): FieldHook => async (args) => {
  try {
    return await hook(args);
  }
  catch (error) {
    throw error instanceof ValidationError ? nameField(error, field, args.req) : error;
  }
};

/**
 * Puts the label of a field into the errors of its hooks. The canonical hook of the SDK throws them without a label
 * and without a translator, so staff would read an English line with the name of a column.
 */
export function nameInvalidFields(fields: Field[]): Field[] {
  return mapFields(fields, (field) => {
    if (!("hooks" in field) || !field.hooks?.beforeValidate) {
      return field;
    }

    return {
      ...field,
      hooks: {
        ...field.hooks,
        beforeValidate: field.hooks.beforeValidate.map((hook) => withFieldName(hook, field)),
      },
    } as Field;
  });
}
