import type {
  CheckboxField,
  DateField,
  JoinField,
  NumberField,
  TextField
} from "payload";

import { z } from "zod";

import {
  bankCardField,
  type FieldOptions,
  jalaliDateField,
  type JalaliDateFieldOptions,
  moneyField,
  type MoneyFieldOptions,
  shebaField,
  slugField,
  type SlugFieldOptions
} from "@nexload-sdk/payload-fields";
import { field } from "@nexload-sdk/payload-schema";
import { toEnglishDigits } from "@nexload-sdk/persian/digits";
import { normalizePostalCode as normalizeSdkPostalCode } from "@nexload-sdk/persian/identity";
import { toE164Mobile } from "@nexload-sdk/persian/mobile";
import { stripInvisible } from "@nexload-sdk/persian/text";
import { cardNumberSchema, shebaSchema } from "@nexload-sdk/persian/zod";

// Text and number fields are unions of a single-value and a `hasMany` variant.
// Every semantic field here stores one value, so the `hasMany` variant is excluded.
type NativePayload<TField> = Omit<
  Exclude<TField, { hasMany: true }>,
  "defaultValue" | "name"
>;

type MoneyOptions = Omit<MoneyFieldOptions, "currency" | "name"> & {
  nullable?: boolean
  required?: boolean
};
type JalaliOptions = Omit<JalaliDateFieldOptions, "name"> & {
  nullable?: boolean
  required?: boolean
};
type BankFieldOptions = Omit<FieldOptions, "name"> & {
  nullable?: boolean
  required?: boolean
};
type SemanticTextOptions = {
  access?: TextField["access"]
  description?: string
  hidden?: boolean
  index?: boolean
  label?: string
  nullable?: boolean
  readOnly?: boolean
  required?: boolean
  unique?: boolean
};

const INVALID_MOBILE_MESSAGE = "شماره همراه معتبر نیست.";
const INVALID_POSTAL_CODE_MESSAGE = "کدپستی باید ۱۰ رقم معتبر باشد.";
const INVALID_PATTERN_MESSAGE = "فقط حروف و ارقام لاتین مجاز است.";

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
    } satisfies NativePayload<TextField>,
    schema,
  });
}

function withoutReserved<
  TField extends { defaultValue?: unknown, name: string }
> (config: TField): {
  defaultValue: TField["defaultValue"]
  payload: Omit<TField, "defaultValue" | "name">
} {
  const { defaultValue, name, ...payload } = config;
  void name;

  return { defaultValue, payload, };
}

// Payload `required` follows the top-level option, defaulting to `!nullable`;
// it replaces any `overrides.required` the caller passed.
function resolvePresence<
  TOptions extends {
    nullable?: boolean
    overrides?: object
    required?: boolean
  }
> (options: TOptions) {
  const { nullable = false, required = !nullable, ...factoryOptions } = options;

  return {
    factoryOptions,
    nullable,
    overrides: { ...factoryOptions.overrides, required, },
  };
}

export function canonicalMoney (
  name: string, options: MoneyOptions = {}
) {
  const { factoryOptions, nullable, overrides, } = resolvePresence(options);
  const { defaultValue, payload, } = withoutReserved(moneyField({
    ...factoryOptions,
    currency: "IRT",
    display: {
      digits: "persian",
      grouping: true,
      locale: "fa-IR",
      showCurrency: true,
      ...factoryOptions.display,
    },
    minMinorUnits: factoryOptions.minMinorUnits ?? 0,
    name,
    overrides,
  }));

  const schema = z.number().int()
    .safe()
    .nonnegative();

  return field.native({
    ...(typeof defaultValue === "number" ? { defaultValue, } : {}),
    payload: payload as NativePayload<NumberField>,
    schema: nullable ? schema.nullable() : schema,
  });
}

export function canonicalJalaliDate (
  name: string, options: JalaliOptions = {}
) {
  const { factoryOptions, nullable, overrides, } = resolvePresence(options);
  const { defaultValue, payload, } = withoutReserved(jalaliDateField({
    ...factoryOptions,
    name,
    overrides,
  }));

  const schema = z.iso.datetime();

  return field.native({
    ...(typeof defaultValue === "string" ? { defaultValue, } : {}),
    payload: payload as NativePayload<DateField>,
    schema: nullable ? schema.nullable() : schema,
  });
}

export function canonicalSheba (
  name: string, options: BankFieldOptions = {}
) {
  const { factoryOptions, nullable, overrides, } = resolvePresence(options);
  const { payload, } = withoutReserved(shebaField({
    ...factoryOptions,
    name,
    overrides,
  }));
  const schema = shebaSchema();

  return field.native({
    payload: payload as NativePayload<TextField>,
    schema: nullable ? schema.nullable() : schema,
  });
}

export function canonicalCardNumber (
  name: string, options: BankFieldOptions = {}
) {
  const { factoryOptions, nullable, overrides, } = resolvePresence(options);
  const { payload, } = withoutReserved(bankCardField({
    ...factoryOptions,
    name,
    overrides,
  }));
  const schema = cardNumberSchema();

  return field.native({
    payload: payload as NativePayload<TextField>,
    schema: nullable ? schema.nullable() : schema,
  });
}

export function canonicalSlug (options: SlugFieldOptions = {}) {
  const [
    slugConfig,
    lockConfig
  ] = slugField(options);
  const slug = withoutReserved(slugConfig);
  const lock = withoutReserved(lockConfig);

  return {
    slug: field.native({
      ...(typeof slug.defaultValue === "string"
        ? { defaultValue: slug.defaultValue, }
        : {}),
      payload: slug.payload as NativePayload<TextField>,
      schema: z.string().trim()
        .min(1),
    }),
    slugLock: field.native({
      ...(typeof lock.defaultValue === "boolean"
        ? { defaultValue: lock.defaultValue, }
        : {}),
      payload: lock.payload as NativePayload<CheckboxField>,
      schema: z.boolean(),
    }),
  } as const;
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
    } as NativePayload<TextField>,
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

export function virtualFullNameField () {
  return field.native({
    payload: {
      type: "text",
      virtual: true,
      label: "نام کامل",
      admin: { readOnly: true, },
      hooks: {
        afterRead: [
          ({ siblingData, }) => {
            const firstName
              = typeof siblingData.firstName === "string"
                ? siblingData.firstName.trim()
                : "";
            const lastName
              = typeof siblingData.lastName === "string"
                ? siblingData.lastName.trim()
                : "";

            return (
              [
                firstName,
                lastName
              ].filter(Boolean).join(" ") || "بدون نام"
            );
          }
        ],
      },
    } satisfies NativePayload<TextField>,
    schema: z.string(),
  });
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
