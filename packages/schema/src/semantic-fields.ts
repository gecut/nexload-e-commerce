import type {
  CheckboxField,
  DateField,
  JoinField,
  NumberField,
  TextField
} from "payload";

import { z } from "zod";

import {
  jalaliDateField,
  type JalaliDateFieldOptions,
  moneyField,
  type MoneyFieldOptions,
  slugField,
  type SlugFieldOptions
} from "@nexload-sdk/payload-fields";
import { field } from "@nexload-sdk/payload-schema";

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

const PERSIAN_DIGITS = "۰۱۲۳۴۵۶۷۸۹";
const ARABIC_DIGITS = "٠١٢٣٤٥٦٧٨٩";

function latinDigits (value: string): string {
  return [...value]
    .map((character) => {
      const persianIndex = PERSIAN_DIGITS.indexOf(character);

      if (persianIndex >= 0) return String(persianIndex);
      const arabicIndex = ARABIC_DIGITS.indexOf(character);

      return arabicIndex >= 0 ? String(arabicIndex) : character;
    })
    .join("");
}

export function normalizeIranianMobile (input: string): string {
  const compact = latinDigits(input).replace(
    /[\s()-]/gu, ""
  );
  const international = compact.startsWith("0098")
    ? `+98${compact.slice(4)}`
    : compact.startsWith("98")
      ? `+${compact}`
      : compact.startsWith("0")
        ? `+98${compact.slice(1)}`
        : compact;

  if (!(/^\+989\d{9}$/u).test(international)) {
    throw new Error("شماره همراه معتبر نیست.");
  }

  return international;
}

export function normalizePostalCode (input: string): string {
  const normalized = latinDigits(input).replace(
    /[\s-]/gu, ""
  );

  if (!(/^\d{10}$/u).test(normalized) || (/^(\d)\1{9}$/u).test(normalized)) {
    throw new Error("کدپستی باید ۱۰ رقم معتبر باشد.");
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

export function canonicalMoney (
  name: string, options: MoneyOptions = {}
) {
  const { nullable = false, required = !nullable, ...factoryOptions } = options;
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
    overrides: {
      ...factoryOptions.overrides,
      required,
    },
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
  const { nullable = false, required = !nullable, ...factoryOptions } = options;
  const { defaultValue, payload, } = withoutReserved(jalaliDateField({
    ...factoryOptions,
    name,
    overrides: {
      ...factoryOptions.overrides,
      required,
    },
  }));

  const schema = z.iso.datetime();

  return field.native({
    ...(typeof defaultValue === "string" ? { defaultValue, } : {}),
    payload: payload as NativePayload<DateField>,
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
  index?: boolean
  maxLength?: number
  minLength?: number
  unique?: boolean
} = {}) {
  const baseSchema = z
    .string()
    .trim()
    .min(options.minLength ?? 1)
    .max(options.maxLength ?? 500);

  return field.native({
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
    schema: options.nullable ? baseSchema.nullable() : baseSchema,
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
