import type { CollectionConfig, Field, Option } from "payload";

import { adminSdkCopy, type SdkEntityCopy, type SdkFieldCopy } from "./_admin-sdk-copy.constants";
import { mapFields } from "./_map-fields.util";

const refusal = (slug: string, reason: string) => new Error(`sdk copy "${slug}": ${reason}`);

const optionValue = (option: Option) => (typeof option === "string" ? option : option.value);
const optionsOf = (field: Field) => (field.type === "select" || field.type === "radio" ? field.options : []);

/**
 * Out of the form and out of the columns and filters of a list. `admin.hidden` alone hides a field in the form only,
 * so such a field needs a text.
 */
const isOutOfPanel = (field: Field) => (
  ("hidden" in field && field.hidden === true)
  || (field.admin !== undefined && "disabled" in field.admin && field.admin.disabled === true)
);

/** The help of the SDK is English, so it goes also when the copy has none. */
function withHelp(field: Field, description: string | undefined): Field {
  if (!field.admin) {
    return description === undefined ? field : { ...field, admin: { description } } as Field;
  }
  const { description: _own, ...admin } = field.admin as { description?: unknown };

  return { ...field, admin: { ...admin, ...(description === undefined ? {} : { description }) } } as Field;
}

function presentField(field: Field, path: string, slug: string, copy: SdkFieldCopy): Field {
  const options = optionsOf(field);
  const words = copy.options ?? {};
  const unknown = Object.keys(words).find((value) => !options.some((option) => optionValue(option) === value));

  if (unknown !== undefined) {
    throw refusal(slug, `unknown option "${unknown}" of "${path}"`);
  }
  if (copy.label === undefined) {
    throw refusal(slug, `no text for field "${path}"`);
  }

  return {
    ...withHelp(field, copy.description),
    label: copy.label,
    ...(copy.rows ? { labels: copy.rows } : {}),
    ...(options.length === 0 ? {} : {
      options: options.map((option) => {
        const value = optionValue(option);
        const label = words[value];

        if (label === undefined) {
          throw refusal(slug, `no text for option "${value}" of "${path}"`);
        }

        return { ...(typeof option === "string" ? {} : option), label, value };
      }),
    }),
  } as Field;
}

function presentCollection(collection: CollectionConfig, copy: SdkEntityCopy): CollectionConfig {
  const { slug } = collection;
  const met = new Set<string>();
  const fields = mapFields(collection.fields, (field, path) => {
    // A container without a name has the path of its parent and no text of its own here.
    if (!("name" in field && field.name)) {
      return field;
    }
    const own = copy.fields[path];

    met.add(path);
    if (own) {
      return presentField(field, path, slug, own);
    }
    if (isOutOfPanel(field)) {
      return field;
    }

    throw refusal(slug, `no text for field "${path}"`);
  });
  const unknown = Object.keys(copy.fields).find((path) => !met.has(path));

  if (unknown !== undefined) {
    throw refusal(slug, `unknown field "${unknown}"`);
  }

  return {
    ...collection,
    admin: { ...collection.admin, description: copy.description },
    fields,
    labels: copy.labels,
  };
}

/**
 * Gives the collections of the SDK packages their Persian texts. It throws when the copy and a collection do not
 * match, so an update of a package that renames or adds something stops the load instead of showing English.
 */
export function applySdkCopy(
  collections: CollectionConfig[],
  copy: Record<string, SdkEntityCopy> = adminSdkCopy,
): CollectionConfig[] {
  const unknown = Object.keys(copy).find((slug) => !collections.some((collection) => collection.slug === slug));

  if (unknown !== undefined) {
    throw new Error(`sdk copy: unknown collection "${unknown}"`);
  }

  return collections.map((collection) => {
    const own = copy[collection.slug];

    return own ? presentCollection(collection, own) : collection;
  });
}
