import type { CheckboxField, TextField } from "payload";

import { z } from "zod";

import { slugField, type SlugFieldOptions } from "@nexload-sdk/payload-fields";
import { field } from "@nexload-sdk/payload-schema";

import type { NativeFieldPayload } from "./_native-payload.types";

import { splitReservedFieldProps } from "./_payload-config.util";

export function canonicalSlug (options: SlugFieldOptions = {}) {
  const [
    slugConfig,
    lockConfig
  ] = slugField(options);
  const slug = splitReservedFieldProps(slugConfig);
  const lock = splitReservedFieldProps(lockConfig);

  return {
    slug: field.native({
      ...(typeof slug.defaultValue === "string"
        ? { defaultValue: slug.defaultValue, }
        : {}),
      payload: slug.payload as NativeFieldPayload<TextField>,
      schema: z.string().trim()
        .min(1),
    }),
    slugLock: field.native({
      ...(typeof lock.defaultValue === "boolean"
        ? { defaultValue: lock.defaultValue, }
        : {}),
      payload: lock.payload as NativeFieldPayload<CheckboxField>,
      schema: z.boolean(),
    }),
  } as const;
}
