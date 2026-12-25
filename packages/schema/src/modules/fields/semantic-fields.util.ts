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
import * as persianIdentity from "@nexload-sdk/persian/identity";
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

function toIranianMobile (input: string): string | null {
  // A bare national number without the leading zero or a country code was never accepted here.
  return (/^9\d{9}$/u).test(compactMobile(input)) ? null : toE164Mobile(input);
}

export function normalizeIranianMobile (input: string): string {
  const normalized = toIranianMobile(input);

  if (!normalized) {
    throw new Error(INVALID_MOBILE_MESSAGE);
  }

  return normalized;
}

export function normalizePostalCode (input: string): string {
  const normalized = persianIdentity.normalizePostalCode(input);

  if (!normalized) {
    throw new Error(INVALID_POSTAL_CODE_MESSAGE);
  }

  return normalized;
}

// A refused value is an issue, not an exception: an exception leaves `safeParse`, and the panel cannot name the field.
function normalizedText (
  normalize: (input: string) => string | null,
  message: string
) {
  return z.string().trim()
    .transform((value, context) => {
      const normalized = normalize(value);

      if (normalized) {
        return normalized;
      }
      context.issues.push({ code: "custom", input: value, message, });

      return z.NEVER;
    });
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
  const schema = normalizedText(toIranianMobile, INVALID_MOBILE_MESSAGE);

  return semanticTextField(
    options.nullable ? schema.nullable() : schema, {
      description:
        options.description
        ?? "شماره همراه با کد ایران ذخیره می‌شود؛ نمونه: ‎+989120000000",
      label: options.label ?? "شماره همراه",
      ...options,
    }
  );
}

export function postalCodeField (options: SemanticTextOptions = {}) {
  const schema = normalizedText(persianIdentity.normalizePostalCode, INVALID_POSTAL_CODE_MESSAGE);

  return semanticTextField(
    options.nullable ? schema.nullable() : schema, {
      description: options.description ?? "کدپستی ۱۰ رقمی",
      label: options.label ?? "کدپستی",
      ...options,
    }
  );
}

export function inverseJoinField (
  collection: string, on: string, label?: string, description?: string
) {
  return field.native({
    payload: {
      type: "join",
      collection,
      on,
      ...(label ? { label, } : {}),
      maxDepth: 1,
      admin: { allowCreate: true, ...(description ? { description, } : {}), },
    } as Omit<JoinField, "name">,
  });
}
