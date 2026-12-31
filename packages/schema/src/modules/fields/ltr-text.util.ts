import type { TextField } from "payload";

import * as z from "zod";

import { field } from "@nexload-sdk/payload-schema";

import type { NativeFieldPayload, SemanticTextOptions } from "./_native-payload.types";

const INVALID_PATTERN_MESSAGE = "فقط حرف و عدد انگلیسی وارد کنید.";

export function ltrTextField (options: SemanticTextOptions & {
  defaultValue?: string
  index?: boolean
  maxLength?: number
  minLength?: number
  pattern?: RegExp
  patternMessage?: string
  unique?: boolean
} = {}) {
  const lengthSchema = z
    .string()
    .trim()
    .min(options.minLength ?? 1)
    .max(options.maxLength ?? 500);
  const baseSchema = options.pattern
    ? lengthSchema.regex(options.pattern, options.patternMessage ?? INVALID_PATTERN_MESSAGE)
    : lengthSchema;

  return field.native({
    ...(options.defaultValue === undefined ? {} : { defaultValue: options.defaultValue, }),
    payload: {
      type: "text",
      required: options.required ?? !options.nullable,
      index: options.index,
      unique: options.unique,
      maxLength: options.maxLength,
      minLength: options.minLength,
      label: options.label,
      access: options.access,
      admin: {
        rtl: false,
        className: "ltr-field ltr-field--monospace",
        description: options.description,
        hidden: options.hidden,
        readOnly: options.readOnly,
      },
    } as NativeFieldPayload<TextField>,
    // An admin clears a nullable field by emptying the input, which submits "" or spaces: store that as null.
    schema: options.nullable
      ? z.union([
        z.string().trim().max(0).transform(() => null),
        baseSchema,
        z.null()
      ])
      : baseSchema,
  });
}
