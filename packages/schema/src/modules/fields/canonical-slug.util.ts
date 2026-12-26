import type { CheckboxField, FieldHook, TextField } from "payload";

import { z } from "zod";

import { slugField, type SlugFieldOptions } from "@nexload-sdk/payload-fields";
import { field } from "@nexload-sdk/payload-schema";

import type { NativeFieldPayload } from "./_native-payload.types";

import { splitReservedFieldProps } from "./_payload-config.util";

const buttonLabels = {
  change: { en: "Change link", fa: "تغییر لینک", },
  generate: { en: "Build from the title", fa: "ساخت خودکار از عنوان", },
} satisfies SlugFieldOptions["labels"];

/**
 * A draft may have no link: a refused draft would stop every autosave of the text. The link is empty when somebody
 * clears its box, or when the title has no letter and no digit. The publication still asks for it.
 */
const allowNoLinkInDraft: FieldHook = ({ data, value, }) => {
  const link: unknown = value;

  return link === "" && data?._status === "draft" ? null : link;
};

/**
 * The public link of a document, and its lock. It is built from the title once and then stays, because a changed link
 * breaks the old one. A draft saved without a title has no link yet, so it takes the first title. `options` win over
 * every default, key by key.
 */
export function canonicalSlug (options: SlugFieldOptions = {}) {
  const {
    labels,
    overrides,
    regenerateOnSourceChange = (stored) => !stored[options.name ?? "slug"],
    ...rest
  } = options;
  const [
    slugConfig,
    lockConfig
  ] = slugField({
    ...rest,
    regenerateOnSourceChange,
    labels: { ...buttonLabels, ...labels, },
    overrides: {
      slug: {
        label: "لینک صفحه",
        ...overrides?.slug,
        admin: {
          description: "با تغییر لینک، لینک قبلی کار نمی‌کند.",
          ...overrides?.slug?.admin,
        },
      },
      // A copy gets a link of its own, also when somebody typed the link of the first document.
      lock: { disableDuplicate: true, label: "قفل لینک", ...overrides?.lock, },
    },
  });
  // After the hook that builds the link and before the check of the value.
  const slug = splitReservedFieldProps({
    ...slugConfig,
    hooks: {
      ...slugConfig.hooks,
      beforeValidate: [...slugConfig.hooks?.beforeValidate ?? [], allowNoLinkInDraft],
    },
  });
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
