import type {
  DateField,
  JoinField,
  TextField
} from "payload";

import { z } from "zod";

import {
  bankCardField,
  type FieldOptions,
  jalaliDateField,
  type JalaliDateFieldOptions,
  shebaField
} from "@nexload-sdk/payload-fields";
import { field } from "@nexload-sdk/payload-schema";
import { toEnglishDigits } from "@nexload-sdk/persian/digits";
import { normalizePostalCode as normalizeSdkPostalCode } from "@nexload-sdk/persian/identity";
import { toE164Mobile } from "@nexload-sdk/persian/mobile";
import { stripInvisible } from "@nexload-sdk/persian/text";
import { cardNumberSchema, shebaSchema } from "@nexload-sdk/persian/zod";

import type { NativeFieldPayload, SemanticTextOptions } from "./_native-payload.types";

import { resolveFieldPresence, splitReservedFieldProps } from "./_payload-config.util";

type JalaliOptions = Omit<JalaliDateFieldOptions, "name"> & {
  nullable?: boolean
  required?: boolean
};
type BankFieldOptions = Omit<FieldOptions, "name"> & {
  nullable?: boolean
  required?: boolean
};

const INVALID_MOBILE_MESSAGE = "شماره همراه معتبر نیست.";
const INVALID_POSTAL_CODE_MESSAGE = "کدپستی باید ۱۰ رقم معتبر باشد.";

// Cleans the input the same way `@nexload-sdk/persian` does before it matches a prefix.
function compactMobile (input: string): string {
  return toEnglishDigits(stripInvisible(input)).replace(
    /[\s().-]/gu, ""
  );
}

export function normalizeIranianMobile (input: string): string {
  // A bare national number without the leading zero or a country code was never accepted here.
  if ((/^9\d{9}$/u).test(compactMobile(input))) {
    throw new Error(INVALID_MOBILE_MESSAGE);
  }

  const normalized = toE164Mobile(input);

  if (!normalized) {
    throw new Error(INVALID_MOBILE_MESSAGE);
  }

  return normalized;
}

export function normalizePostalCode (input: string): string {
  const normalized = normalizeSdkPostalCode(input);

  if (!normalized) {
    throw new Error(INVALID_POSTAL_CODE_MESSAGE);
  }

  return normalized;
}

function semanticTextField (
  schema: z.ZodType<string> | z.ZodType<string | null>,
  options: SemanticTextOptions
) {
  return field.native({
    payload: {
      type: "text",
      required: options.required ?? !options.nullable,
      index: options.index,
      unique: options.unique,
      access: options.access,
      ...(options.label ? { label: options.label, } : {}),
      admin: {
        rtl: false,
        className: "ltr-field",
        hidden: options.hidden,
        readOnly: options.readOnly,
        ...(options.description ? { description: options.description, } : {}),
      },
    } satisfies NativeFieldPayload<TextField>,
    schema,
  });
}

export function canonicalJalaliDate (
  name: string, options: JalaliOptions = {}
) {
  const { factoryOptions, nullable, overrides, } = resolveFieldPresence(options);
  const { defaultValue, payload, } = splitReservedFieldProps(jalaliDateField({
    ...factoryOptions,
    name,
    overrides,
  }));

  const schema = z.iso.datetime();

  return field.native({
    ...(typeof defaultValue === "string" ? { defaultValue, } : {}),
    payload: payload as NativeFieldPayload<DateField>,
    schema: nullable ? schema.nullable() : schema,
  });
}

export function canonicalSheba (
  name: string, options: BankFieldOptions = {}
) {
  const { factoryOptions, nullable, overrides, } = resolveFieldPresence(options);
  const { payload, } = splitReservedFieldProps(shebaField({
    ...factoryOptions,
    name,
    overrides,
  }));
  const schema = shebaSchema();

  return field.native({
    payload: payload as NativeFieldPayload<TextField>,
    schema: nullable ? schema.nullable() : schema,
  });
}

export function canonicalCardNumber (
  name: string, options: BankFieldOptions = {}
) {
  const { factoryOptions, nullable, overrides, } = resolveFieldPresence(options);
  const { payload, } = splitReservedFieldProps(bankCardField({
    ...factoryOptions,
    name,
    overrides,
  }));
  const schema = cardNumberSchema();

  return field.native({
    payload: payload as NativeFieldPayload<TextField>,
    schema: nullable ? schema.nullable() : schema,
  });
}

export function iranianMobileField (options: SemanticTextOptions = {}) {
  const baseSchema = z.string().trim()
    .transform(normalizeIranianMobile);

  return semanticTextField(
    options.nullable
      ? z.union([
        baseSchema,
        z.null()
      ])
      : baseSchema, {
      description:
        options.description
        ?? "شماره همراه با کد ایران ذخیره می‌شود؛ نمونه: ‎+989120000000",
      label: options.label ?? "شماره همراه",
      ...options,
    }
  );
}

export function postalCodeField (options: SemanticTextOptions = {}) {
  const baseSchema = z.string().trim()
    .transform(normalizePostalCode);

  return semanticTextField(
    options.nullable
      ? z.union([
        baseSchema,
        z.null()
      ])
      : baseSchema, {
      description: options.description ?? "کدپستی ۱۰ رقمی",
      label: options.label ?? "کدپستی",
      ...options,
    }
  );
}

export function inverseJoinField (
  collection: string, on: string
) {
  return field.native({
    payload: {
      type: "join",
      collection,
      on,
      maxDepth: 1,
      admin: { allowCreate: true, },
    } as Omit<JoinField, "name">,
  });
}
