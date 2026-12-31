import type { NumberField } from "payload";

import * as z from "zod";

import { moneyField, type MoneyFieldOptions } from "@nexload-sdk/payload-fields";
import { field } from "@nexload-sdk/payload-schema";

import type { NativeFieldPayload } from "./_native-payload.types";

import { resolveFieldPresence, splitReservedFieldProps } from "./_payload-config.util";

type MoneyOptions = Omit<MoneyFieldOptions, "currency" | "name"> & {
  nullable?: boolean
  required?: boolean
};

export function canonicalMoney (
  name: string, options: MoneyOptions = {}
) {
  const { factoryOptions, nullable, overrides, } = resolveFieldPresence(options);
  const { defaultValue, payload, } = splitReservedFieldProps(moneyField({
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
    payload: payload as NativeFieldPayload<NumberField>,
    schema: nullable ? schema.nullable() : schema,
  });
}
